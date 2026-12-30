import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const patterns = [
  /AIza[0-9A-Za-z_-]{35}/g,
  /gh[pousr]_[A-Za-z0-9]{30,}/g,
  /-----BEGIN (?:RSA |OPENSSH |EC )?PRIVATE KEY-----/g
];
export function isWebp(value) {
  if(typeof value!=='string'||value.length<20||value.length%4!==0||!/^[A-Za-z0-9+/]+={0,2}$/.test(value))return false;
  const b=Buffer.from(value,'base64');
  return b.length>=12&&b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP'&&b.readUInt32LE(4)+8===b.length;
}
export function inspectText(text,scanBundle=false){
  if(scanBundle){
    const entries=JSON.parse(text);
    if(!entries||Array.isArray(entries)||typeof entries!=='object')throw Error('Invalid scan bundle');
    for(const [key,value] of Object.entries(entries))if(/^\d+$/.test(key)&&isWebp(value))delete entries[key];
    text=JSON.stringify(entries);
  }
  return patterns.some(p=>{p.lastIndex=0;return p.test(text)});
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const root=path.resolve(process.argv[2]||'dist');
  let count=0;
  function walk(dir){
    for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
      const f=path.join(dir,entry.name);
      if(entry.isDirectory())walk(f);
      else if(/\.(?:json|html|js|txt|xml|css|webmanifest|map)$/i.test(entry.name)){
        const rel=path.relative(root,f).replaceAll('\\','/');
        if(inspectText(fs.readFileSync(f,'utf8'),/^data\/scans\/[a-z0-9-]+\/part-\d+\.json$/.test(rel))){
          console.error('Possible secret:',rel);count++;
        }
      }
    }
  }
  walk(root);
  console.log('Potential secret files:',count);
  if(count)process.exitCode=1;
}
