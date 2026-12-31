import {searchAliases} from './devotional-aliases.mjs';
import {languageCollections} from './library-collections.mjs';
import {assertDistinctSources} from './source-identity.mjs';
import {createHybrid,articleUrl} from './hybrid.mjs';
import {readArticles} from './content-store.mjs';
import {loadEnv} from './gemini.mjs';
import {renderBooks} from './books.mjs';
import {makeBloom} from './search-bloom.mjs';
import {mantraBlocks, loadChapters, versePassages} from './book-loader.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
loadEnv(root);
const content=path.resolve(process.env.BHAKTI_CONTENT_DIR || path.join(root,'../bhakti-content'));
const out=path.join(root,'dist');
const read=(f,fallback)=>{try{return JSON.parse(fs.readFileSync(path.join(content,f),'utf8'))}catch{return fallback}};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cats={Daily:'दैनिक भक्ति',Bhakti:'भक्ति',Granth:'ग्रंथ संग्रह',Pooja:'पूजा विधि',Vrat:'व्रत त्योहार',Mantra:'मंत्र ज्ञान',Mandir:'मंदिर दर्शन'};
const icons={Daily:'☀',Bhakti:'ॐ',Granth:'▤',Pooja:'♨',Vrat:'✺',Mantra:'✧',Mandir:'♜'};
const articles=readArticles(content).filter(a=>a.status==='published'&&/^[a-z0-9-]+$/.test(a.slug)&&cats[a.category]&&Array.isArray(a.paragraphs)).sort((a,b)=>String(b.date).localeCompare(String(a.date)));
const books=read('books.json',[]).filter(b=>b.rightsStatus==='verified'&&b.license&&/^https:\/\//.test(b.sourceUrl||'')&&Array.isArray(b.rightsEvidence)&&b.rightsEvidence.length&&/^[a-z0-9-]+$/.test(b.slug||'')&&/^[a-z0-9-]+\.txt$/.test(b.textFile||''));
if(new Set(books.map(b=>b.slug)).size!==books.length)throw Error('Duplicate library slug');
for(const book of books){
  const chapters=loadChapters(book,content);
  if(!chapters.length)throw Error('No readable chapters for '+book.slug);
  if(book.stableChapterIds){
    const ids=chapters.map(c=>c.chapterId);
    if(ids.some(id=>!Number.isSafeInteger(id)||id<1)||new Set(ids).size!==ids.length)throw Error('Invalid permanent chapter IDs: '+book.slug);
  }
  if(book.format==='page-groups'){
    if(!book.pageGroupIds)throw Error('Missing permanent page group mapping: '+book.slug);
    const ids=Object.values(book.pageGroupIds);
    if(new Set(ids).size!==ids.length)throw Error('Duplicate permanent chapter IDs: '+book.slug);
  }
}
const events=read('events.json',[]).filter(e=>e.verified===true&&/^\d{4}-\d{2}-\d{2}$/.test(e.date)&&/^https:\/\//.test(e.sourceUrl||''));
const videos=read('videos.json',[]).filter(v=>/^[\w-]{11}$/.test(v.id));
const date=new Intl.DateTimeFormat('hi-IN',{dateStyle:'full',timeZone:'Asia/Kolkata'}).format(new Date());
const base=(process.env.SITE_BASE||'https://bhakti.bharatdn.com').replace(/\/$/,'');
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});
fs.cpSync(path.join(root,'assets'),path.join(out,'assets'),{recursive:true});
const year=Number(new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric'}).format(new Date()));
const hybrid=createHybrid(out,root,year);
const put=hybrid.put;
const brand='<span class="brandmark" aria-hidden="true">ॐ</span><span class="brandtext">भक्ति धारा<small>BHAKTI DHARA</small></span>';
const nav='<a href="/">मुखपृष्ठ</a><a href="/articles/">भक्ति लेख</a><a href="/library/">ग्रंथालय</a><a href="/devotional-index/">मंत्र, स्तोत्र एवं पद</a><a href="/calendar/">व्रत त्योहार</a><a href="/videos/">वीडियो</a>';
function page(title,desc,url,body){return '<!doctype html><html lang="hi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(title)+' | भक्ति धारा</title><meta name="description" content="'+esc(desc)+'"><link rel="canonical" href="'+esc(base+url)+'"><meta property="og:title" content="'+esc(title)+'"><meta property="og:description" content="'+esc(desc)+'"><link rel="stylesheet" href="/assets/style.css"><link rel="stylesheet" href="/assets/book.css"><script defer src="/assets/site.js"></script></head><body><div class="topline"><span>✦ &nbsp; श्रद्धा · ज्ञान · संस्कृति</span><span id="today-date"></span></div><header><a class="brand" href="/">'+brand+'</a><button class="menu" aria-label="मेन्यू" aria-expanded="false">☰</button><nav>'+nav+'</nav><a class="searchlink" href="/search/" aria-label="खोजें">⌕ <span>खोजें</span></a></header><main>'+body+'</main><footer><div><strong>भक्ति धारा</strong><p>श्रद्धा, अध्ययन और भारतीय सांस्कृतिक ज्ञान का संग्रह।</p></div><div><a href="/about/">हमारे बारे में</a> · <a href="/privacy/">गोपनीयता</a> · <a href="/feed.xml">RSS</a></div></footer></body></html>'}
function art(cat){return '<div class="cardart art-'+esc(cat)+'"><span>'+icons[cat]+'</span></div>'}
function card(a){return '<a class="card" href="'+articleUrl(a)+'">'+art(a.category)+'<div class="cardbody"><span class="tag">'+cats[a.category]+'</span><h3>'+esc(a.title)+'</h3><p>'+esc(a.paragraphs[0].slice(0,105))+'…</p><span class="read">लेख पढ़ें →</span></div></a>'}
const grid=arr=>'<div class="grid">'+arr.map(card).join('')+'</div>';
const intro='<section class="hero"><div class="herocopy"><span class="eyebrow">✦ &nbsp; सनातन ज्ञान का संग्रह</span><h1>भक्ति और ज्ञान की<br><em>पावन धारा</em></h1><p>ग्रंथ, मंत्र, पूजा विधि और पर्वों से जुड़ा ज्ञान एक ही स्थान पर खोजें।</p><div class="actions"><a class="primary" href="/library/">ग्रंथालय देखें <b>→</b></a><a class="secondary" href="/articles/">भक्ति लेख पढ़ें</a></div></div><img class="temple" src="/assets/temple.svg" alt="सूर्योदय में मंदिर का कलात्मक चित्रण"></section>';
const catlinks='<section class="section"><div class="sectionhead"><div><span class="kicker">EXPLORE</span><h2>विषय के अनुसार खोजें</h2></div></div><div class="categories">'+Object.entries(cats).map(([k,v])=>'<a href="/category/'+k+'/"><span class="cicon">'+icons[k]+'</span><b>'+v+'</b></a>').join('')+'</div></section>';
const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const daily=articles.filter(a=>a.category==='Daily');const feature=daily.length?daily[Math.floor(Date.now()/86400000)%daily.length]:null;
const featuredBooks=[...books.filter(b=>b.verseAnchors||b.language==="hi"),...books.filter(b=>!b.verseAnchors&&b.language!=="hi")].slice(0,6);
const home=intro+catlinks+(feature?'<section class="section"><div class="sectionhead"><div><span class="kicker">DAILY BHAKTI</span><h2>आज की भक्ति</h2></div></div>'+grid([feature])+'</section>':'')+'<section class="section"><div class="sectionhead"><div><span class="kicker">BHAKTI JOURNAL</span><h2>नवीन भक्ति लेख</h2></div><a class="more" href="/articles/">सभी लेख →</a></div>'+grid(articles.slice(0,6))+'</section><section class="librarybanner"><div><span class="kicker">READING ROOM</span><h2>ग्रंथालय</h2><p>स्रोत और संस्करण की जानकारी के साथ ग्रंथों का संग्रह।</p></div><a class="primary" href="/library/">संग्रह देखें →</a></section>'+ (books.length?'<section class="section"><div class="sectionhead"><div><span class="kicker">BHAKTI LIBRARY</span><h2>चयनित ग्रंथ</h2></div></div><div class="bookcards">'+featuredBooks.map(b=>'<a class="bookcard" href="/library/'+b.slug+'/"><span>▤</span><div><b>'+esc(b.title)+'</b><small>'+esc(b.author)+'</small></div></a>').join('')+'</div></section>':'');
put('index.html',page('मुखपृष्ठ','हिंदी भक्ति लेख, पूजा विधि और ग्रंथ संग्रह','/',home));
function heading(t,s=''){return '<div class="pagehead"><span class="kicker">BHAKTI DHARA</span><h1>'+esc(t)+'</h1><p>'+esc(s)+'</p></div>'}
put('articles/index.html',page('भक्ति लेख','सभी भक्ति लेख','/articles/',heading('भक्ति लेख')+grid(articles.slice(0,60))+'<p class="notice"><a href="/archive/">सभी पुराने लेख देखें →</a></p>'));
for(const [k,v] of Object.entries(cats))put('category/'+k+'/index.html',page(v,v,'/category/'+k+'/',heading(v)+grid(articles.filter(a=>a.category===k).slice(0,60))+'<p><a href="/archive/">पुराने लेख →</a></p>'));
for(const a of articles){const url=articleUrl(a);const refs=(a.sources||[]).filter(s=>/^https:\/\//.test(s.url||''));put(articleUrl(a).slice(1)+'index.html',page(a.title,a.paragraphs[0],url,'<article class="reader"><a href="/category/'+a.category+'/">← '+cats[a.category]+'</a><h1>'+esc(a.title)+'</h1><div class="readingmeta">'+esc(a.date)+' · '+cats[a.category]+'</div>'+a.paragraphs.map(p=>'<p>'+esc(p)+'</p>').join('')+(refs.length?'<h2>स्रोत</h2>'+refs.map(s=>'<p><a rel="noopener" href="'+esc(s.url)+'">'+esc(s.name||s.url)+'</a></p>').join(''):'')+ '<p><a href="https://www.facebook.com/sharer/sharer.php?u='+encodeURIComponent(base+url+'?utm_source=facebook&utm_medium=share')+'" rel="noopener noreferrer" target="_blank">Facebook पर साझा करें ↗</a></p><hr><h2>संबंधित लेख</h2>'+grid(articles.filter(b=>b.category===a.category&&b.slug!==a.slug).slice(0,3))+'</article>'))}
const bookList=books.length?'<div class="libraryfilters"><label for="library-query">ग्रंथ खोजें</label><input id="library-query" placeholder="नाम या लेखक"><label for="library-language">भाषा</label><select id="library-language"><option value="">सभी भाषाएँ</option>'+[...new Set(books.map(b=>b.language||'und'))].sort().map(l=>'<option value="'+esc(l)+'">'+esc(({hi:'हिंदी',mr:'मराठी',bn:'बंगाली',as:'असमिया',kn:'कन्नड़',ta:'तमिल',te:'तेलुगु',gu:'गुजराती',ml:'मलयालम',sa:'संस्कृत',en:'अंग्रेज़ी',und:'अन्य'})[l]||l)+'</option>').join('')+'</select><label for="library-kind">प्रकार</label><select id="library-kind"><option value="">सभी प्रकार</option>'+[...new Set(books.map(b=>b.kind||'ग्रंथ'))].sort().map(k=>'<option value="'+esc(k)+'">'+esc(k)+'</option>').join('')+'</select><p id="library-count" aria-live="polite"></p></div><div class="bookcards">'+books.map(b=>'<a class="bookcard libraryitem" data-aliases="'+esc(searchAliases(b.title))+'" data-language="'+esc(b.language||'und')+'" data-kind="'+esc(b.kind||'ग्रंथ')+'" href="/library/'+b.slug+'/"><span aria-hidden="true">▤</span><div><b>'+esc(b.title)+'</b><small>'+esc(b.author)+' · '+esc(({hi:'हिंदी',mr:'मराठी',bn:'बंगाली',as:'असमिया',kn:'कन्नड़',ta:'तमिल',te:'तेलुगु',gu:'गुजराती',ml:'मलयालम',sa:'संस्कृत',en:'अंग्रेज़ी'})[b.language]||'अन्य')+'</small></div></a>').join('')+'</div>':'<p class="notice">सत्यापित संस्करण जोड़े जाने पर यहाँ दिखेंगे।</p>';
put('assets/search/library.json',JSON.stringify(books.map(b=>({title:b.title+' · '+b.author,url:'/library/'+b.slug+'/',text:(b.kind||'ग्रंथ')+' '+searchAliases(b.title)}))));
const languageGroups=languageCollections(books);
const languageLinks='<nav aria-label="भाषा के अनुसार ग्रंथ"><ul>'+languageGroups.map(g=>'<li><a href="/library/language/'+g.code+'/">'+esc(g.name)+' · '+g.books.length+'</a></li>').join('')+'</ul></nav>';
for(const g of languageGroups){
 const url='/library/language/'+g.code+'/';
 const list='<ul>'+g.books.map(b=>'<li><a href="/library/'+b.slug+'/">'+esc(b.title)+'</a> · '+esc(b.author)+'</li>').join('')+'</ul>';
 put('library/language/'+g.code+'/index.html',page(g.name+' ग्रंथालय',g.name+' के '+g.books.length+' संस्करण',url,heading(g.name+' ग्रंथालय')+'<section class="reader"><p><a href="/library/">सभी ग्रंथ</a></p>'+list+'</section>'));
}
put('library/index.html',page('ग्रंथालय','सत्यापित पुस्तक संग्रह','/library/',heading('ग्रंथालय','पुस्तकें और उनके संस्करण')+languageLinks+bookList));
assertDistinctSources(books);
renderBooks(books,content,{put,page,heading,esc,out});
put('assets/search/scan-sections.json',JSON.stringify(books.flatMap(b=>(b.scanSections||[]).map(s=>({
 title:s.title+' · '+b.title,text:b.title+' '+s.title,url:'/library/'+b.slug+'/'+(b.sectionPages?'section-':'chapter-')+s.scanPage+'/'
})))));

put('assets/search/ocr-manifests.json',JSON.stringify(books.filter(b=>b.format==='facsimile'&&b.ocrFile).map(b=>b.slug)));
const mantraEntries=books.filter(b=>b.mantraIndex).flatMap(b=>{
  const text=fs.readFileSync(path.join(content,b.textFile),'utf8').replace(/\r/g,'');
  return mantraBlocks(text).filter(v=>v.id).map(v=>({title:b.title+' · मंत्र '+v.number,text:v.text,url:'/library/'+b.slug+'/chapter-1/#mantra-'+v.id}));
});
const stotraEntries=books.filter(b=>b.kind==='स्तोत्र').map(b=>({title:b.title,url:'/library/'+b.slug+'/chapter-1/'}));
const aartiEntries=books.filter(b=>b.kind==='आरती').map(b=>({title:b.title,url:'/library/'+b.slug+'/'}));
const padEntries=books.filter(b=>b.kind==='भक्ति पद'||b.language==='hi').map(b=>({title:b.title,url:'/library/'+b.slug+'/'}));
const verseIndex=books.filter(b=>b.verseAnchors).map(b=>{
  const chapters=loadChapters(b,content);
  const items=chapters.map((c,i)=>{
    const url='/library/'+b.slug+'/chapter-'+(c.chapterId??i+1)+'/';
    const links=b.verseTriplets?'':versePassages(c.text,b.verseTriplets,b.verseBare,b.verseDotted).filter(v=>v.id).map(v=>'<a href="'+url+'#verse-'+v.id+'">'+v.id+'</a>').join(' · ');
    return '<li><a href="'+url+'">'+esc(c.title)+'</a>'+(links?' · '+links:'')+'</li>';
  }).join('');
  return '<h3><a href="/library/'+b.slug+'/">'+esc(b.title)+'</a></h3><details><summary>अध्याय अनुक्रमणिका</summary><ol>'+items+'</ol></details>';
}).join('');
const verseBooks=books.filter(b=>b.verseAnchors);
const padBooks=books.filter(b=>b.format==='page-groups'||b.format==='verse-groups'||b.format==='numbered-poems');
put('assets/search/pad-manifests.json',JSON.stringify(padBooks.map(b=>b.slug)));
for(const b of padBooks){
  put('assets/search/pads-'+b.slug+'.json',JSON.stringify(loadChapters(b,content).map((c,i)=>({
    title:b.title+' · '+c.title,text:c.text,url:'/library/'+b.slug+'/chapter-'+(c.chapterId??i+1)+'/'
  }))));
}
put('assets/search/verse-manifests.json',JSON.stringify(verseBooks.map(b=>b.slug)));
const verseBlooms={},verseShards={};
for(const b of verseBooks){
  const entries=loadChapters(b,content).flatMap((c,i)=>versePassages(c.text,b.verseTriplets,b.verseBare,b.verseDotted).filter(v=>v.id).map(v=>({
    title:b.title+' · '+(i+1)+' / '+v.id,text:v.text,url:'/library/'+b.slug+'/chapter-'+(c.chapterId??i+1)+'/#verse-'+v.id
  })));
  if(entries.length>15000){
    verseShards[b.slug]=[];
    for(let start=0;start<entries.length;start+=5000){
      const part=entries.slice(start,start+5000),name='verses-'+b.slug+'-part-'+Math.floor(start/5000)+'.json';
      const json=JSON.stringify(part);
      if(Buffer.byteLength(json)>20*1024*1024)throw Error('Verse shard too large: '+name);
      put('assets/search/'+name,json);
      verseShards[b.slug].push({name,bloom:makeBloom(part)});
    }
  }else{
    put('assets/search/verses-'+b.slug+'.json',JSON.stringify(entries));
    verseBlooms[b.slug]=makeBloom(entries);
  }
}
put('assets/search/verse-blooms.json',JSON.stringify(verseBlooms));
put('assets/search/verse-shards.json',JSON.stringify(verseShards));
const indexList=items=>'<ul class="devotional-list">'+items.map(v=>'<li><a href="'+esc(v.url)+'">'+esc(v.title)+'</a>'+(v.text?'<small>'+esc(v.text.slice(0,110))+'</small>':'')+'</li>').join('')+'</ul>';
put('devotional-index/index.html',page('मंत्र, स्तोत्र एवं पद','मूल पाठ और स्रोत के साथ मंत्र, स्तोत्र और भक्ति पद','/devotional-index/',heading('मंत्र, स्तोत्र एवं पद','ग्रंथ और मूल पाठ के अनुसार चयन')+'<section class="reader"><h2>क्रमांकित मंत्र</h2>'+indexList(mantraEntries)+'<h2>श्लोक अनुक्रमणिका</h2>'+verseIndex+'<h2>स्तोत्र संग्रह</h2>'+indexList(stotraEntries)+'<h2>आरती संग्रह</h2>'+indexList(aartiEntries)+'<h2>हिंदी पद एवं ग्रंथ</h2>'+indexList(padEntries)+'<p><a href="/library/">सभी ग्रंथ देखें →</a></p></section>'));
put('calendar/index.html',page('व्रत त्योहार','व्रत और त्योहार के लेख','/calendar/',heading('व्रत त्योहार','तिथि के लिए स्थानीय पंचांग से मिलान करें।')+'<div class="reader"><h2>आने वाले पर्व</h2>'+(events.filter(e=>e.date>=day).sort((a,b)=>a.date.localeCompare(b.date)).map(e=>'<p>'+esc(e.date)+' · '+esc(e.title)+' · <a href="'+esc(e.sourceUrl)+'">स्रोत</a></p>').join('')||'<p>सत्यापित तिथियाँ जोड़े जाने पर यहाँ दिखेंगी।</p>')+'</div>'+grid(articles.filter(a=>a.category==='Vrat'))));
put('videos/index.html',page('वीडियो','भक्ति वीडियो','/videos/',heading('वीडियो')+(videos.length?'<div class="grid">'+videos.map(v=>'<div class="card"><iframe loading="lazy" title="'+esc(v.title)+'" src="https://www.youtube-nocookie.com/embed/'+v.id+'" allowfullscreen></iframe><div class="cardbody">'+esc(v.title)+'</div></div>').join('')+'</div>':'<p class="notice">चैनल के वीडियो जल्द जोड़े जाएँगे।</p>')));
const months=[...new Set(articles.map(a=>a.date?.slice(0,7)).filter(x=>/^[0-9]{4}-(0[1-9]|1[0-2])$/.test(x)))].sort().reverse();
for(const month of months){const list=articles.filter(a=>a.date?.startsWith(month));put('archive/'+month+'/index.html',page('लेख संग्रह '+month,'मासिक भक्ति लेख','/archive/'+month+'/',heading('लेख संग्रह '+month)+grid(list)))}
put('archive/index.html',page('लेख संग्रह','मासिक संग्रह','/archive/',heading('लेख संग्रह')+months.map(m=>'<p><a href="/archive/'+m+'/">'+m+'</a></p>').join('')));
put('search/index.html',page('खोजें','भक्ति सामग्री खोजें','/search/',heading('खोजें')+'<section class="section"><label for="search-scope">सामग्री</label><select id="search-scope"><option value="all">सभी</option><option value="verses">श्लोक</option><option value="pads">पद और साखियाँ</option><option value="books">ग्रंथ</option><option value="articles">लेख</option></select><label for="search-year">लेख का वर्ष</label><select id="search-year"><option value="all">सभी वर्ष</option></select><input id="query" placeholder="नाम या श्लोक लिखें…" aria-label="भक्ति सामग्री खोजें"><div id="results"></div></section>'));
const years=[...new Set(articles.map(a=>a.date?.slice(0,4)).filter(y=>/^[0-9]{4}$/.test(y)))].sort().reverse();
put('assets/search/years.json',JSON.stringify(years));
for(const y of years)put('assets/search/'+y+'.json',JSON.stringify(articles.filter(a=>a.date?.startsWith(y)).map(a=>({title:a.title,url:articleUrl(a),text:a.paragraphs[0].slice(0,160)}))));
for(const [slug,title,txt] of [['about','हमारे बारे में','भक्ति धारा हिंदी में भक्ति और सांस्कृतिक अध्ययन के लिए बनाया गया संग्रह है।'],['privacy','गोपनीयता','इस स्थिर वेबसाइट पर सार्वजनिक खाते और टिप्पणियाँ नहीं हैं। बाहरी वीडियो खोलने पर उनकी गोपनीयता नीति लागू हो सकती है।']])put(slug+'/index.html',page(title,txt,'/'+slug+'/',heading(title,txt)));
function htmlUrls(dir,prefix=''){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?htmlUrls(path.join(dir,e.name),prefix+e.name+'/'):e.name==='index.html'?['/'+prefix]:[])}
hybrid.finish();
put('404.html',page('पृष्ठ नहीं मिला','पृष्ठ नहीं मिला','/404/',heading('पृष्ठ नहीं मिला')));
const urls=[...new Set([...htmlUrls(out),...hybrid.virtual])];
const xmlHead='<?xml version="1.0" encoding="UTF-8"?>';
const chunks=[];for(let i=0;i<urls.length;i+=10000)chunks.push(urls.slice(i,i+10000));
const urlset=arr=>xmlHead+'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+arr.map(u=>'<url><loc>'+esc(base+u)+'</loc></url>').join('')+'</urlset>';
if(chunks.length===1)put('sitemap.xml',urlset(chunks[0]));else{chunks.forEach((c,i)=>put('sitemap-'+(i+1)+'.xml',urlset(c)));put('sitemap.xml',xmlHead+'<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+chunks.map((_,i)=>'<sitemap><loc>'+esc(base+'/sitemap-'+(i+1)+'.xml')+'</loc></sitemap>').join('')+'</sitemapindex>')}
put('feed.xml','<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>भक्ति धारा</title><link>'+esc(base)+'</link><description>भक्ति लेख</description>'+articles.slice(0,30).map(a=>'<item><title>'+esc(a.title)+'</title><link>'+esc(base+articleUrl(a))+'</link><description>'+esc(a.paragraphs[0])+'</description></item>').join('')+'</channel></rss>');
put('robots.txt','User-agent: *\nAllow: /\nSitemap: '+base+'/sitemap.xml\n');
console.log('Built',articles.length,'articles and',books.length,'verified books in',out);
