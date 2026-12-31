import fs from 'node:fs';
const shared=JSON.parse(fs.readFileSync(new URL('./shared-archive-sources.json',import.meta.url),'utf8'));
export function sourceIdentity(url){
  try {
    const u=new URL(url);
    const m=u.hostname==='archive.org'&&u.pathname.match(/^\/(?:details|download)\/([^/]+)/);
    return m?decodeURIComponent(m[1]).toLowerCase():null;
  }catch{return null}
}
export function assertDistinctSources(books){
  const seen=new Map();
  for(const b of books){
    if(b.format!=='facsimile')continue;
    const id=sourceIdentity(b.sourceUrl);
    if(!id)continue;
    if(!seen.has(id))seen.set(id,[]);
    const group=seen.get(id);group.push(b.slug);
    if(group.length>1&&!group.every(s=>shared[id]?.includes(s)))
      throw Error('Duplicate archive source '+id+' for '+group.join(', '));
  }
}
