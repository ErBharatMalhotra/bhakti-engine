import fs from 'node:fs';
import path from 'node:path';
import {loadChapters} from './book-loader.mjs';
import {assertDistinctSources} from './source-identity.mjs';
const dir=path.resolve(process.argv[2]||'../bhakti-content');
const books=JSON.parse(fs.readFileSync(path.join(dir,'books.json'),'utf8'));
const errors=[];let pages=0;
try{assertDistinctSources(books)}catch(e){errors.push(e.message)}
const slugs=new Set();
for(const b of books){
 try{
  if(slugs.has(b.slug))throw Error('Duplicate slug');
  slugs.add(b.slug);
  if(b.rightsStatus!=='verified'||!b.license||!b.rightsEvidence?.length||!/^https:\/\//.test(b.sourceUrl))throw Error('Missing rights metadata');
  const chapters=loadChapters(b,dir);
  if(!chapters.length)throw Error('No chapters');
  const ids=new Set();
  chapters.forEach((c,i)=>{
   const id=c.chapterId??i+1;
   if(ids.has(id))throw Error('Duplicate chapter '+id);
   ids.add(id);
   if(b.format==='facsimile'){
    const f=path.join(dir,'scans',b.scanDirectory,c.scanPage+'.webp');
    if(!fs.existsSync(f))throw Error('Missing scan '+c.scanPage);
    const fd=fs.openSync(f,'r'),header=Buffer.alloc(12);
    try{if(fs.readSync(fd,header,0,12,0)!==12||header.toString('ascii',0,4)!=='RIFF'||header.toString('ascii',8,12)!=='WEBP')throw Error('Invalid WebP '+c.scanPage)}finally{fs.closeSync(fd)}
    pages++;
   }
  });
 }catch(e){errors.push(b.slug+': '+e.message)}
}
console.log(JSON.stringify({editions:books.length,scanPages:pages,errors},null,2));
if(errors.length)process.exitCode=1;
