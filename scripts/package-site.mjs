import fs from 'node:fs';
import path from 'node:path';
const src=path.resolve(process.argv[2]||'dist'),dest=path.resolve(process.argv[3]||'../bhakti-content/site');
if(path.basename(dest)!=='site'||src===dest||dest.startsWith(src+path.sep)||src.startsWith(dest+path.sep)||!fs.existsSync(path.join(src,'index.html')))throw Error('Invalid site paths');
fs.rmSync(dest,{recursive:true,force:true});fs.cpSync(src,dest,{recursive:true});console.log('Packaged',dest);
