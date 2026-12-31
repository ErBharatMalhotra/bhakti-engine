document.querySelector('.menu')?.addEventListener('click',e=>{
 const open=document.querySelector('header nav').classList.toggle('open');
 e.currentTarget.setAttribute('aria-expanded',String(open));
});
const date=document.querySelector('#today-date');
if(date)date.textContent=new Intl.DateTimeFormat('hi-IN',{dateStyle:'full',timeZone:'Asia/Kolkata'}).format(new Date());
function mayContainVerse(encoded,term){
 if(!encoded||term.length<3)return true;
 const bits=atob(encoded);
 for(let i=0;i<term.length-2;i++){
  let h=2166136261;
  for(let j=i;j<i+3;j++)h=Math.imul(h^term.charCodeAt(j),16777619);
  const a=h>>>0,b=((a>>>16)^Math.imul(a,0x45d9f3b))>>>0;
  for(const p of [a&65535,(a+b)&65535,(a+2*b)&65535])
   if(!(bits.charCodeAt(p>>>3)&(1<<(p&7))))return false;
 }
 return true;
}
const q=document.querySelector('#query'),results=document.querySelector('#results'),year=document.querySelector('#search-year'),scope=document.querySelector('#search-scope');
if(q&&results&&year&&scope){
 let years=[],timer,revision=0;
 const memo=new Map();
 function json(url){
  if(!memo.has(url))memo.set(url,fetch(url).then(r=>{if(!r.ok)throw Error();return r.json()}));
  return memo.get(url);
 }
 async function show(){
  const id=++revision,term=q.value.trim().toLowerCase();
  results.replaceChildren();if(!term)return;
  results.textContent='खोज रहे हैं…';
  const match=x=>(x.title+' '+x.text).toLowerCase().includes(term);
  try{
   const found=[];
   if(['all','books'].includes(scope.value)&&year.value==='all'){
    found.push(...(await json('/assets/search/library.json')).filter(match).slice(0,50));
   }
   if(['all','books'].includes(scope.value)&&year.value==='all'&&found.length<50&&term.length>=3){
    const slugs=await json('/assets/search/ocr-manifests.json').catch(()=>[]);
    for(const slug of slugs){
     if(id!==revision||found.length>=50)break;
     found.push(...(await json('/assets/search/ocr-'+slug+'.json')).filter(match).slice(0,50-found.length));
    }
   }
   if(['all','books'].includes(scope.value)&&year.value==='all'&&found.length<50){
    found.push(...(await json('/assets/search/scan-sections.json').catch(()=>[])).filter(match).slice(0,50-found.length));
   }
   if(['all','articles'].includes(scope.value)){
    for(const y of year.value==='all'?years:[year.value]){
     if(id!==revision||found.length>=50)break;
     found.push(...(await json('/assets/search/'+y+'.json')).filter(match).slice(0,50-found.length));
    }
   }
   if(['all','verses'].includes(scope.value)&&found.length<50&&term.length>=2){
    const slugs=await json('/assets/search/verse-manifests.json');
    const blooms=await json('/assets/search/verse-blooms.json').catch(()=>({}));
    const shards=await json('/assets/search/verse-shards.json').catch(()=>({}));
    for(const slug of slugs){
     if(id!==revision||found.length>=50)break;
     if(!mayContainVerse(blooms[slug],term))continue;
     if(shards[slug]){
      for(const part of shards[slug]){
       if(id!==revision||found.length>=50)break;
       if(mayContainVerse(part.bloom,term))found.push(...(await json('/assets/search/'+part.name)).filter(match).slice(0,50-found.length));
      }
     }else found.push(...(await json('/assets/search/verses-'+slug+'.json')).filter(match).slice(0,50-found.length));
    }
   }
   if(['all','pads'].includes(scope.value)&&found.length<50&&term.length>=2){
    const slugs=await json('/assets/search/pad-manifests.json');
    for(const slug of slugs){
     if(id!==revision||found.length>=50)break;
     found.push(...(await json('/assets/search/pads-'+slug+'.json')).filter(match).slice(0,50-found.length));
    }
   }
   if(id!==revision)return;
   results.replaceChildren();if(!found.length)results.textContent='कोई परिणाम नहीं मिला।';
   for(const x of found){const p=document.createElement('p'),a=document.createElement('a');a.href=x.url;a.textContent=x.title;p.append(a);results.append(p)}
  }catch{if(id===revision)results.textContent='खोज उपलब्ध नहीं है।'}
 }
 json('/assets/search/years.json').then(v=>{
  years=v;for(const y of v){const o=document.createElement('option');o.value=y;o.textContent=y;year.append(o)}show();
 }).catch(()=>{results.textContent='खोज उपलब्ध नहीं है।'});
 q.value=new URLSearchParams(location.search).get('q')||'';
 q.addEventListener('input',()=>{revision++;clearTimeout(timer);timer=setTimeout(show,250)});
 year.addEventListener('change',show);scope.addEventListener('change',()=>{year.value='all';show()});
}
const libraryQuery=document.querySelector('#library-query');
if(libraryQuery){
 const lang=document.querySelector('#library-language'),kind=document.querySelector('#library-kind'),count=document.querySelector('#library-count'),items=[...document.querySelectorAll('.libraryitem')];
 function filterLibrary(){
  let n=0;const q=libraryQuery.value.trim().toLowerCase();
  for(const item of items){
   const visible=(!q||(item.textContent+' '+(item.dataset.aliases||'')).toLowerCase().includes(q))&&(!lang.value||item.dataset.language===lang.value)&&(!kind.value||item.dataset.kind===kind.value);
   item.hidden=!visible;if(visible)n++;
  }
  count.textContent=n+' संग्रह उपलब्ध';
 }
 libraryQuery.addEventListener('input',filterLibrary);lang.addEventListener('change',filterLibrary);kind.addEventListener('change',filterLibrary);filterLibrary();
}
