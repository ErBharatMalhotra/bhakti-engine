import fs from 'node:fs';
import path from 'node:path';
export function bookItems(dir,base){
 const books=JSON.parse(fs.readFileSync(path.join(dir,'books.json'),'utf8'));const out=[];
 for(const b of books){if(b.rightsStatus!=='verified'||!b.license||!Array.isArray(b.rightsEvidence)||!b.rightsEvidence.length||!/^[a-z0-9-]+$/.test(b.slug)||!/^[a-z0-9-]+\.txt$/.test(b.textFile||''))continue;
  const raw=fs.readFileSync(path.join(dir,b.textFile),'utf8').replace(/\r/g,'').split(/\*\*\* END OF THE PROJECT GUTENBERG EBOOK/i)[0];
  const start=raw.search(/^BOOK I[.(]/m);const body=start>=0?raw.slice(start):raw;
  const re=start>=0?/^[ \t]*Canto ([IVXLC]+)\.[ \t]*(.+)$/gm:/^[ \t]*CHAPTER ([IVX]+)[ \t]*$/gm;
  const matches=[...body.matchAll(re)];let bookNo=0;
  matches.forEach((m,i)=>{if(m[1]==='I')bookNo++;const title=b.title+' · '+(start>=0?'Book '+bookNo+' Canto ':'Chapter ')+m[1];const summary=body.slice(m.index+m[0].length,matches[i+1]?.index??body.length).trim().slice(0,2800).replace(/\s+/g,' ');if(summary.length>=200)out.push({title,url:base+'/library/'+b.slug+'/chapter-'+(i+1)+'/',summary,bookSource:b.sourceUrl})});
 }
 return out;
}
