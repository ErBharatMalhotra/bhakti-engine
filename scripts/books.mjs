import fs from 'node:fs';
import path from 'node:path';
export function renderBooks(books,content,{put,page,heading,esc}){
for(const b of books){
 const u='/library/'+b.slug+'/';let chapters=[];
 if(b.textFile&&/^[a-z0-9-]+\.txt$/.test(b.textFile)){
  const raw=fs.readFileSync(path.join(content,b.textFile),'utf8').replace(/\r/g,'');put('downloads/'+b.textFile,raw);
  const body=raw.split(/\*\*\* END OF THE PROJECT GUTENBERG EBOOK/i)[0];
  const start=body.search(/^BOOK I[.(]/m);const source=start>=0?body.slice(start):body;
  const pattern=start>=0?/^[ \t]*Canto ([IVXLC]+)\.[ \t]*(.+)$/gm:/^[ \t]*CHAPTER ([IVX]+)[ \t]*$/gm;
  const matches=[...source.matchAll(pattern)];let bookNo=0;let prev=0;
  chapters=matches.map((m,i)=>{if(m[1]==='I')bookNo++;return {title:start>=0?'Book '+bookNo+' · Canto '+m[1]+'. '+m[2]:'Chapter '+m[1],text:source.slice(m.index+m[0].length,matches[i+1]?.index??source.length).trim()}});
 }
 if(!chapters.length)chapters=b.chapters||[];
 const notice='<p>This eBook is for the use of anyone anywhere in the United States and most other parts of the world at no cost and with almost no restrictions whatsoever. You may copy it, give it away or re-use it under the terms of the <a href="https://www.gutenberg.org/policy/license.html">Project Gutenberg License</a>. If you are not located in the United States, you will have to check the laws of the country where you are located before using this eBook.</p>';
 const links=chapters.map((c,i)=>'<li><a href="'+u+'chapter-'+(i+1)+'/">'+esc(c.title)+'</a></li>').join('');
 put('library/'+b.slug+'/index.html',page(b.title,b.author,u,heading(b.title,b.author)+'<div class="reader"><p>'+esc(b.license)+'</p><p><a href="'+esc(/^https:\/\//.test(b.sourceUrl)?b.sourceUrl:'#')+'">मूल स्रोत</a></p>'+(b.textFile?'<p><a download href="/downloads/'+esc(b.textFile)+'">पूर्ण पुस्तक डाउनलोड</a></p>':'')+notice+'<h2>अध्याय</h2><ol>'+links+'</ol></div>'));
 chapters.forEach((c,i)=>{const cu=u+'chapter-'+(i+1)+'/';put('library/'+b.slug+'/chapter-'+(i+1)+'/index.html',page(b.title+' — '+c.title,b.author,cu,'<article class="reader"><a href="'+u+'">← पुस्तक सूची</a><h1>'+esc(c.title)+'</h1><p class="readingmeta">'+esc(b.title)+' · '+esc(b.author)+'</p><div class="booktext">'+esc(c.text)+'</div>'+notice+'<p>'+(i?'<a href="'+u+'chapter-'+i+'/">← पिछला अध्याय</a> ':'')+(i+1<chapters.length?'<a href="'+u+'chapter-'+(i+2)+'/">अगला अध्याय →</a>':'')+'</p></article>'))});
}}
