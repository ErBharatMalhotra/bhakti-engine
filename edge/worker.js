const buildVersion='__BHAKTI_BUILD_VERSION__';
function bucket(slug){let h=2166136261;for(const c of slug){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return (h>>>0)%4}
function bundlePath(path){
 let m=path.match(/^\/read\/(\d{4})\/(0[1-9]|1[0-2])\/([a-z0-9-]+)\/$/);
 if(m)return '/data/articles/'+m[1]+'-'+m[2]+'-'+bucket(m[3])+'.json';
 m=path.match(/^\/library\/([a-z0-9-]+)\/(?:chapter-([1-9]\d{0,6})\/)?$/);
 if(m)return '/data/books/'+m[1]+'/part-'+(m[2]?Math.floor((Number(m[2])-1)/25):0)+'.json';
 return null;
}
export default {
 async fetch(request,env,ctx){
  const url=new URL(request.url);
  const scan=url.pathname.match(/^\/scans\/([a-z0-9-]+)\/([1-9]\d{0,6})\.webp$/);
  if(scan){
   if(request.method!=='GET'&&request.method!=='HEAD')return new Response('Method not allowed',{status:405});
   const n=Number(scan[2]), part=Math.floor((n-1)/25);
   const asset=await env.ASSETS.fetch(new Request(new URL('/data/scans/'+scan[1]+'/part-'+part+'.json',url)));
   if(!asset.ok)return new Response('Not found',{status:404});
   let entries;try{entries=await asset.json()}catch{return new Response('Unavailable',{status:503})}
   if(!entries[n])return new Response('Not found',{status:404});
   const bytes=Uint8Array.from(atob(entries[n]),c=>c.charCodeAt(0));
   return new Response(request.method==='HEAD'?null:bytes,{headers:{'Content-Type':'image/webp','Cache-Control':'public, max-age=3600','X-Content-Type-Options':'nosniff'}});
  }
  const key=bundlePath(url.pathname);
  if(!key)return env.ASSETS.fetch(request);
  if(request.method!=='GET'&&request.method!=='HEAD')return new Response('Method not allowed',{status:405,headers:{Allow:'GET, HEAD'}});
  const versionedUrl=new URL(url.origin+url.pathname);
  versionedUrl.searchParams.set('_bhakti_build',buildVersion);
  const cacheKey=new Request(versionedUrl,{method:'GET'});
  const cache=typeof caches!=='undefined'?caches.default:null;
  if(cache){const hit=await cache.match(cacheKey);if(hit)return request.method==='HEAD'?new Response(null,hit):hit}
  const asset=await env.ASSETS.fetch(new Request(new URL(key,url)));
  if(!asset.ok)return new Response('Not found',{status:404});
  let entries;try{entries=await asset.json()}catch{return new Response('Content unavailable',{status:503})}
  const html=entries[url.pathname];if(typeof html!=='string')return new Response('Not found',{status:404});
  const response=new Response(html,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'public, max-age=300, s-maxage=3600','X-Content-Type-Options':'nosniff'}});
  if(cache&&ctx?.waitUntil)ctx.waitUntil(cache.put(cacheKey,response.clone()));
  return request.method==='HEAD'?new Response(null,response):response;
 }
};
