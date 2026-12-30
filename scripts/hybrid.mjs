import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
export function bucket(slug){let h=2166136261;for(const c of slug){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return (h>>>0)%4}
export function articleUrl(a){return a.origin==='gemini'&&/^\d{4}-\d{2}-\d{2}$/.test(a.date||'')?'/read/'+a.date.slice(0,4)+'/'+a.date.slice(5,7)+'/'+a.slug+'/':'/read/'+a.slug+'/'}
export function createHybrid(out,root,year){
 const packs=new Map(),virtual=new Set();
 const worker=fs.readFileSync(path.join(root,'edge/worker.js'),'utf8');
 const hash=createHash('sha256').update(worker);
 let activeBook=null;
 function raw(f,s){const p=path.join(out,f);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,s)}
 function pack(key,url,html){if(!packs.has(key))packs.set(key,{});packs.get(key)[url]=html;virtual.add(url)}
 function put(f,s){
  let m=f.match(/^read\/(\d{4})\/(\d{2})\/([a-z0-9-]+)\/index\.html$/);
  if(m&&Number(m[1])<year-1){const url='/read/'+m[1]+'/'+m[2]+'/'+m[3]+'/';pack('articles/'+m[1]+'-'+m[2]+'-'+bucket(m[3])+'.json',url,s);return}
  m=f.match(/^library\/([a-z0-9-]+)\/(?:chapter-(\d+)\/)?index\.html$/);
  if(m){if(activeBook!==m[1]){if(activeBook)flush('books/'+activeBook+'/');activeBook=m[1]}const n=m[2]?Number(m[2]):0;const part=n?Math.floor((n-1)/25):0;const url='/library/'+m[1]+'/'+(n?'chapter-'+n+'/':'');pack('books/'+m[1]+'/part-'+part+'.json',url,s);return}
  raw(f,s);
 }
 function flush(prefix=''){
  for(const key of [...packs.keys()].filter(k=>k.startsWith(prefix)).sort()){
   const body=JSON.stringify(packs.get(key));
   if(Buffer.byteLength(body)>20*1024*1024)throw Error('Bundle too large: '+key);
   raw('data/'+key,body);hash.update(key).update(body);packs.delete(key);
  }
 }
 function finish(){
  flush();
  raw('_worker.js',worker.replace('__BHAKTI_BUILD_VERSION__',hash.digest('hex').slice(0,20)));
  raw('_routes.json',JSON.stringify({version:1,include:['/read/*','/library/*','/scans/*'],exclude:['/read/'+year+'/*','/read/'+(year-1)+'/*']}));
 }
 return {put,finish,virtual};
}
