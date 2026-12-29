export const bloomBits=65536;
export function bloomPositions(s){
  let h=2166136261;
  for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);
  const a=h>>>0, b=((a>>>16)^Math.imul(a,0x45d9f3b))>>>0;
  return [a&65535,(a+b)&65535,(a+2*b)&65535];
}
export function makeBloom(entries){
  const bits=Buffer.alloc(bloomBits/8);
  for(const e of entries){
    const s=(e.title+' '+e.text).toLowerCase();
    for(let i=0;i<s.length-2;i++)for(const p of bloomPositions(s.slice(i,i+3)))bits[p>>>3]|=1<<(p&7);
  }
  return bits.toString('base64');
}
