export const languageNames={hi:'हिंदी',mr:'मराठी',bn:'बंगाली',as:'असमिया',or:'ओड़िया',kn:'कन्नड़',ta:'तमिल',te:'तेलुगु',gu:'गुजराती',ml:'मलयालम',sa:'संस्कृत',en:'अंग्रेज़ी',und:'अन्य'};
export function languageCollections(books){
 const groups=new Map();
 for(const b of books){
  const code=Object.hasOwn(languageNames,b.language)?b.language:'und';
  if(!groups.has(code))groups.set(code,{code,name:languageNames[code],books:[]});
  groups.get(code).books.push(b);
 }
 return [...groups.values()].sort((a,b)=>a.name.localeCompare(b.name,'hi'));
}
