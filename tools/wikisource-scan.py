"""Collect proofread source verse candidates into a review directory.

Example: python tools/wikisource-scan.py --scan "Kabir Granthavali.pdf" --pages 921 --mode poem --output review/kabir
This tool never modifies books.json or publishes content. Review attribution,
rights and extraction before adding any result to the content repository.
"""
import argparse, html, json, pathlib, re, shutil, subprocess, time, urllib.parse

p=argparse.ArgumentParser()
p.add_argument('--scan',required=True)
p.add_argument('--pages',required=True,type=int)
p.add_argument('--mode',choices=['poem','bold'],required=True)
p.add_argument('--output',required=True)
p.add_argument('--wiki',choices=['hi','sa'],default='hi')
a=p.parse_args()
if not 1<=a.pages<=10000:raise SystemExit('Invalid page count')
out=pathlib.Path(a.output);out.mkdir(parents=True,exist_ok=True)
digits=str.maketrans('0123456789','०१२३४५६७८९')
back=str.maketrans('०१२३४५६७८९','0123456789')
curl=shutil.which('curl.exe') or shutil.which('curl')
if not curl:raise SystemExit('curl is required')
for start in range(1,a.pages+1,25):
    dest=out/(str(start)+'.json')
    if dest.exists():continue
    titles=['पृष्ठ:'+a.scan+'/'+str(n).translate(digits) for n in range(start,min(start+25,a.pages+1))]
    query=urllib.parse.urlencode(dict(action='query',prop='revisions',rvprop='ids|content',rvslots='main',titles='|'.join(titles),format='json'))
    url='https://'+a.wiki+'.wikisource.org/w/api.php?'+query
    for attempt in range(6):
        res=subprocess.run([curl,'-L','-sS','--max-time','60','-A','BhaktiDharaLibrary/1.0 (https://bhakti.bharatdn.com/)',url],capture_output=True)
        try:
            data=json.loads(res.stdout)
            if 'query' in data:break
        except (ValueError,TypeError):pass
        time.sleep(min(60,5*2**attempt))
    else:raise SystemExit('API unavailable at batch '+str(start))
    records=[]
    for page in data['query']['pages'].values():
        rev=page.get('revisions',[{}])[0] if page.get('revisions') else {}
        raw=rev.get('slots',{}).get('main',{}).get('*','')
        number=int(page['title'].rsplit('/',1)[-1].translate(back))
        q=re.search(r'<pagequality\s+level="(\d)"',raw);quality=int(q[1]) if q else 0
        pattern=r'<poem\b[^>]*>(.*?)</poem>' if a.mode=='poem' else r"'''(.*?)'''"
        verses=[]
        if quality>=3:
            for match in re.finditer(pattern,raw,re.S|re.I):
                text=re.sub(r'\{\{[^{}]*\}\}',' ',match[1].replace("'''",""))
                text=re.sub(r'<[^>]+>',' ',text)
                text=re.sub(r'\s+',' ',html.unescape(text)).strip()
                if 25<=len(text)<=600 and re.search(r'[।॥|]',text) and not re.search(r'\{\{|\[\[',text):
                    verses.append(text)
        records.append(dict(page=number,revision=rev.get('revid'),quality=quality,verses=verses))
    dest.write_text(json.dumps(sorted(records,key=lambda x:x['page']),ensure_ascii=False,indent=2),encoding='utf8')
    print('Collected batch',start,flush=True)
    time.sleep(2.5)
