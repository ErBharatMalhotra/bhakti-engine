import {scanRanges} from './scan-ranges.mjs';
import {loadChapters, mantraBlocks, versePassages} from './book-loader.mjs';

export function renderBooks(books, content, {put, page, heading, esc, out}) {
  for (const b of books) {
    const u = '/library/' + b.slug + '/';
    const chapters = loadChapters(b, content);
    if (!chapters.length) continue;
    const gutenberg = /^https:\/\/(www\.)?gutenberg\.org\//.test(b.sourceUrl || '');
    const notice = gutenberg ? '<p>Project Gutenberg edition · <a href="https://www.gutenberg.org/policy/license.html">License</a>. भारत सहित अपने देश में लागू अधिकारों की जाँच करें।</p>' : '';
    const related = /^[a-z0-9-]+$/.test(b.relatedEdition||'') ? '<p><a href="/library/'+esc(b.relatedEdition)+'/">इसी ग्रंथ का संबंधित संस्करण</a></p>' : '';
    const credit = related + '<p>लेखक / अनुवादक · ' + esc(b.author) + '</p><p>' + esc(b.license) + '</p><p><a href="' + esc(/^https:\/\//.test(b.sourceUrl) ? b.sourceUrl : '#') + '">मूल स्रोत और संस्करण</a>'+( /^https:\/\//.test(b.textSourceUrl||'') ? ' · <a href="'+esc(b.textSourceUrl)+'">पाठ संदर्भ</a>' : '')+(/^https:\/\/creativecommons\.org\//.test(b.licenseUrl||'')?' · <a href="'+esc(b.licenseUrl)+'">लाइसेंस</a>':'')+'</p>';
    if (b.format === 'facsimile') {
      if (!/^[a-z0-9-]+$/.test(b.scanDirectory||'')) throw Error('Invalid scan directory');
      const scanRoot=pathModule.join(content,'scans',b.scanDirectory);
      // Pack scan pages to keep the deployment below the Pages file limit.
      const scanPacks=new Map();
      for(const c of chapters){
        const n=c.scanPage, part=Math.floor((n-1)/25);
        if(!scanPacks.has(part))scanPacks.set(part,{});
        const bytes=fsModule.readFileSync(pathModule.join(scanRoot,n+'.webp'));
        scanPacks.get(part)[n]=bytes.toString('base64');
      }
      const packDir=pathModule.join(out,'data','scans',b.scanDirectory);
      fsModule.mkdirSync(packDir,{recursive:true});
      for(const [part,entries] of scanPacks){
        const data=JSON.stringify(entries);
        if(Buffer.byteLength(data)>20*1024*1024)throw Error('Scan bundle too large');
        fsModule.writeFileSync(pathModule.join(packDir,'part-'+part+'.json'),data);
      }
      let ocr={};
      if(b.ocrFile){
        if(!/^ocr\/[a-z0-9-]+\.json$/.test(b.ocrFile)||!/^https:\/\/archive\.org\/details\/[a-zA-Z0-9._-]+$/.test(b.ocrSourceUrl||''))throw Error('Invalid OCR source');
        ocr=JSON.parse(fsModule.readFileSync(pathModule.join(content,b.ocrFile),'utf8'));
        if(!ocr||Array.isArray(ocr)||typeof ocr!=='object')throw Error('Invalid OCR data');
        const validPages=new Set(chapters.map(c=>String(c.scanPage)));
        for(const [n,t] of Object.entries(ocr)){
          if(!validPages.has(n)||typeof t!=='string'||t.length>20000)throw Error('Invalid OCR page');
        }
        const index=chapters.filter(c=>ocr[c.scanPage]?.trim()).map(c=>({
          title:b.title+' · '+c.title,text:ocr[c.scanPage],url:u+'chapter-'+c.chapterId+'/'
        }));
        put('assets/search/ocr-'+b.slug+'.json',JSON.stringify(index));
      }
      const languageNames={hi:'हिंदी',mr:'मराठी',bn:'बंगाली',as:'असमिया',kn:'कन्नड़',ta:'तमिल',te:'तेलुगु',gu:'गुजराती',ml:'मलयालम',sa:'संस्कृत',en:'अंग्रेज़ी'};
      const language=languageNames[b.language]||'मूल भाषा';
      const description=b.description||b.title+' का '+language+' संस्करण। '+b.author+'। मूल मुद्रित पृष्ठों के '+chapters.length+' स्कैन स्रोत जानकारी सहित पढ़ें।';
      const sectionPages=new Set(chapters.map(c=>c.scanPage));
      const sections=(b.scanSections||[]).map(s=>{
        if(typeof s.title!=='string'||!sectionPages.has(s.scanPage))throw Error('Invalid scan section');
        return '<li><a href="'+u+(b.sectionPages?'section-':'chapter-')+s.scanPage+'/">'+esc(s.title)+'</a></li>';
      }).join('');
      if(b.sectionPages){
        const ranges=scanRanges(b.scanSections||[],chapters.map(c=>c.scanPage));
        for(const r of ranges){
          const url=u+'section-'+r.scanPage+'/';
          const images=r.pages.map(n=>'<figure><a href="'+u+'chapter-'+n+'/"><img loading="lazy" style="width:100%;height:auto" src="/scans/'+b.scanDirectory+'/'+n+'.webp" alt="'+esc(r.title)+' · '+n+'"></a><figcaption><a href="'+u+'chapter-'+n+'/">स्कैन पृष्ठ '+n+'</a></figcaption></figure>').join('');
          put('library/'+b.slug+'/section-'+r.scanPage+'/index.html',page(r.title+' — '+b.title,b.author,url,'<article class="reader"><a href="'+u+'">← संग्रह</a><h1>'+esc(r.title)+'</h1><p>'+esc(b.title)+' · मूल मुद्रित पृष्ठ '+esc(r.printedPage)+'</p>'+credit+images+'</article>'));
        }
      }
      const sectionList=sections?'<h2>'+(b.slug==='aarti-sangrah-1888'?'देवता के अनुसार आरतियाँ':'प्रमुख भाग')+'</h2><ul>'+sections+'</ul>':'';
      const scanLink=c=>'<li><a href="'+u+'chapter-'+c.chapterId+'/">'+esc(c.title)+'</a></li>';
      const links=chapters.length>100 ? Array.from({length:Math.ceil(chapters.length/50)},(_,i)=>'<details><summary>स्कैन पृष्ठ '+(i*50+1)+'–'+Math.min((i+1)*50,chapters.length)+'</summary><ol start="'+(i*50+1)+'">'+chapters.slice(i*50,(i+1)*50).map(scanLink).join('')+'</ol></details>').join('') : '<ol>'+chapters.map(scanLink).join('')+'</ol>';
      put('library/'+b.slug+'/index.html',page(b.title,description,u,heading(b.title,b.author)+'<div class="reader"><p>'+esc(description)+'</p>'+credit+'<p>यह मूल संस्करण का स्कैन है। पृष्ठ चित्र रूप में उपलब्ध हैं।</p>'+sectionList+'<h2>पृष्ठ सूची</h2>'+links+'</div>'));
      chapters.forEach((c,i)=>{
        const cu=u+'chapter-'+c.chapterId+'/';
        const image='/scans/'+b.scanDirectory+'/'+c.scanPage+'.webp';
        const transcription=ocr[c.scanPage] ? '<details><summary>खोज योग्य स्वचालित पाठ (OCR)</summary><p>यह मशीन से निकाला गया पाठ है। त्रुटियाँ हो सकती हैं। मूल स्कैन से मिलाएँ। <a href="'+esc(b.ocrSourceUrl)+'">मूल स्रोत / OCR संदर्भ</a></p><div class="booktext" style="white-space:pre-wrap">'+esc(ocr[c.scanPage])+'</div></details>' : '';
        const body='<article class="reader"><a href="'+u+'">← पुस्तक सूची</a><h1>'+esc(b.title)+' · '+esc(c.title)+'</h1><p><a href="'+image+'">पूरा चित्र खोलें</a></p><img src="'+image+'" alt="'+esc(c.title)+'" style="display:block;width:100%;height:auto" loading="eager">'+transcription+'<p>'+(i?'<a href="'+u+'chapter-'+chapters[i-1].chapterId+'/">← पिछला पृष्ठ</a> · ':'')+(i+1<chapters.length?'<a href="'+u+'chapter-'+chapters[i+1].chapterId+'/">अगला पृष्ठ →</a>':'')+'</p>'+credit+'</article>';
        put('library/'+b.slug+'/chapter-'+c.chapterId+'/index.html',page(b.title+' — '+c.title,description+' '+c.title,cu,body));
      });
      continue;
    }
    const download = b.textFile ? '<p><a download href="/downloads/' + esc(b.textFile) + '">मूल पाठ डाउनलोड</a></p>' : '';
    // Downloads are copied as files by the build so that HTML escaping cannot alter the text.
    if (b.textFile) {
      const {readFileSync} = fsModule;
      const {join} = pathModule;
      const sourceText=['source-chapters','page-groups','numbered-poems'].includes(b.format)
        ? b.title+'\n'+b.author+'\n'+b.sourceUrl+'\n\n'+chapters.filter(c=>!c.supplemental).map(c=>c.title+'\n\n'+c.text).join('\n\n')
        : readFileSync(join(content, b.textFile));
      put('downloads/' + b.textFile, sourceText);
    }
    const chapterId=i=>chapters[i].chapterId??i+1;
    const linkFor = (c,i) => '<li><a href="' + u + 'chapter-' + chapterId(i) + '/">' + esc(c.title) + '</a></li>';
    let links=chapters.map(linkFor).join('');
    let chapterList='<ol>'+links+'</ol>';
    if(chapters.length>100){
      const groups=new Map();
      chapters.forEach((c,i)=>{
        const section=c.title.includes(' · ')?c.title.split(' · ')[0]:'अध्याय';
        if(!groups.has(section))groups.set(section,[]);
        groups.get(section).push({c,i});
      });
      chapterList=[...groups].map(([name,items])=>{
        const chunks=[];
        for(let start=0;start<items.length;start+=50){
          const part=items.slice(start,start+50);
          const list='<ol>'+part.map(({c,i})=>linkFor(c,i)).join('')+'</ol>';
          chunks.push(items.length>50?'<details><summary>पाठ '+(start+1)+'–'+(start+part.length)+'</summary>'+list+'</details>':list);
        }
        return '<details><summary>'+esc(name)+' · '+items.length+' पाठ</summary>'+chunks.join('')+'</details>';
      }).join('');
    }
    if(b.poemIndexFile){
      const poems=chapters.filter(c=>c.supplemental);
      chapterList='<h3>स्कैन पृष्ठ समूह</h3><ol>'+chapters.filter(c=>!c.supplemental).map(c=>linkFor(c,chapters.indexOf(c))).join('')+'</ol>'+
        '<h3>अलग-अलग पद</h3><ol>'+poems.map(c=>linkFor(c,chapters.indexOf(c))).join('')+'</ol>';
    }
    put('library/' + b.slug + '/index.html', page(b.title, b.author, u, heading(b.title, b.author) + '<div class="reader">' + credit + download + notice + '<h2>अध्याय और पाठ</h2>' + chapterList + '</div>'));
    chapters.forEach((c, i) => {
      const cu = u + 'chapter-' + chapterId(i) + '/';
      const verses=b.verseAnchors?versePassages(c.text,b.verseTriplets,b.verseBare,b.verseDotted):[];
      const text = b.verseAnchors ? verses.map(v=>v.id?'<span id="verse-'+v.id+'">'+esc(v.text)+'</span>':esc(v.text)).join('') : b.mantraIndex ? mantraBlocks(c.text).map(v => v.id ? '<span id="mantra-' + v.id + '">' + esc(v.text) + '</span>' : esc(v.text)).join('\n\n') : esc(c.text);
      const verseNav=verses.some(v=>v.id)?'<details><summary>श्लोक चुनें</summary><p>'+verses.filter(v=>v.id).map(v=>'<a href="#verse-'+v.id+'">'+v.id+'</a>').join(' · ')+'</p></details>':'';
      const wiki=['sa','mr'].includes(b.sourceWiki)?b.sourceWiki:'hi';
      const pageSources=c.sourcePages?.length ? '<details><summary>मूल पाठ के स्रोत पृष्ठ</summary><ul>'+c.sourcePages.map(s=>{
        const href=/^https:\/\/sa\.wikisource\.org\/wiki\//.test(s.url||'')?s.url:'https://'+wiki+'.wikisource.org/w/index.php?oldid='+esc(s.revision);
        return '<li><a href="'+esc(href)+'">स्रोत पृष्ठ '+esc(s.page)+'</a></li>';
      }).join('')+'</ul></details>' : '';
      const body = '<article class="reader"><a href="' + u + '">← पुस्तक सूची</a><h1>' + esc(c.title) + '</h1><p class="readingmeta">' + esc(b.title) + '</p>' + verseNav + '<div class="booktext">' + text + '</div>' + credit + pageSources + notice + '<p>' + (i ? '<a href="' + u + 'chapter-' + chapterId(i-1) + '/">← पिछला अध्याय</a> ' : '') + (i+1 < chapters.length ? '<a href="' + u + 'chapter-' + chapterId(i+1) + '/">अगला अध्याय →</a>' : '') + '</p></article>';
      put('library/' + b.slug + '/chapter-' + chapterId(i) + '/index.html', page(b.title + ' — ' + c.title, b.author, cu, body));
    });
  }
}
import * as fsModule from 'node:fs';
import * as pathModule from 'node:path';
