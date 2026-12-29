document.querySelector('.menu')?.addEventListener('click',e=>{const open=document.querySelector('header nav').classList.toggle('open');e.currentTarget.setAttribute('aria-expanded',String(open))});
const date=document.querySelector('#today-date');if(date)date.textContent=new Intl.DateTimeFormat('hi-IN',{dateStyle:'full',timeZone:'Asia/Kolkata'}).format(new Date());
const q=document.querySelector('#query'),results=document.querySelector('#results'),year=document.querySelector('#search-year');
if(q&&results&&year){
 let years=[],timer,revision=0;const memo=new Map();
 async function loadYear(y){if(!memo.has(y))memo.set(y,fetch('/assets/search/'+y+'.json').then(r=>{if(!r.ok)throw Error();return r.json()}));return memo.get(y)}
 fetch('/assets/search/years.json').then(r=>r.json()).then(v=>{years=v;for(const y of v){const o=document.createElement('option');o.value=y;o.textContent=y;year.append(o)}show()}).catch(()=>{results.textContent='खोज उपलब्ध नहीं है।'});
 async function show(){const id=++revision,term=q.value.trim().toLowerCase();results.replaceChildren();if(!term)return;results.textContent='खोज रहे हैं…';
  try{let found=[];if(year.value==='all'){const books=await fetch('/assets/search/library.json').then(r=>r.ok?r.json():[]);if(id!==revision)return;found.push(...books.filter(x=>(x.title+' '+x.text).toLowerCase().includes(term)).slice(0,50))}for(const y of year.value==='all'?years:[year.value]){if(found.length>=50)break;const items=await loadYear(y);if(id!==revision)return;found.push(...items.filter(x=>(x.title+' '+x.text).toLowerCase().includes(term)).slice(0,50-found.length));if(found.length>=50)break}
   results.replaceChildren();if(!found.length)results.textContent='कोई लेख नहीं मिला।';for(const x of found){const p=document.createElement('p'),a=document.createElement('a');a.href=x.url;a.textContent=x.title;p.append(a);results.append(p)}
  }catch{if(id===revision)results.textContent='खोज उपलब्ध नहीं है।'}
 }
 q.value=new URLSearchParams(location.search).get('q')||'';q.addEventListener('input',()=>{revision++;clearTimeout(timer);timer=setTimeout(show,250)});year.addEventListener('change',show);
}
const libraryQuery=document.querySelector('#library-query');
if(libraryQuery){
 const lang=document.querySelector('#library-language'),kind=document.querySelector('#library-kind'),count=document.querySelector('#library-count'),items=[...document.querySelectorAll('.libraryitem')];
 function filterLibrary(){let n=0;const q=libraryQuery.value.trim().toLowerCase();for(const item of items){const visible=(!q||item.textContent.toLowerCase().includes(q))&&(!lang.value||item.dataset.language===lang.value)&&(!kind.value||item.dataset.kind===kind.value);item.hidden=!visible;if(visible)n++}count.textContent=n+' संग्रह उपलब्ध'}
 libraryQuery.addEventListener('input',filterLibrary);lang.addEventListener('change',filterLibrary);kind.addEventListener('change',filterLibrary);filterLibrary();
}
