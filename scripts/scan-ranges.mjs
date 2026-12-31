export function scanRanges(sections,pages){
 const valid=new Set(pages);
 let previous=0;
 return sections.map((s,i)=>{
  const start=s.scanPage, end=(sections[i+1]?.scanPage??(Math.max(...pages)+1))-1;
  if(typeof s.title!=='string'||!valid.has(start)||start<=previous||end<start)throw Error('Invalid scan section range');
  previous=start;
  return {...s,pages:pages.filter(n=>n>=start&&n<=end)};
 });
}
