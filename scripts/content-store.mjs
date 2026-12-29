import fs from 'node:fs';
import path from 'node:path';
export function readArticles(dir){
 const all=JSON.parse(fs.readFileSync(path.join(dir,'articles.json'),'utf8'));
 const folder=path.join(dir,'articles');
 if(fs.existsSync(folder))for(const f of fs.readdirSync(folder).filter(x=>/^\d{4}-(0[1-9]|1[0-2])\.json$/.test(x)).sort())all.push(...JSON.parse(fs.readFileSync(path.join(folder,f),'utf8')));
 return all;
}
export function saveGenerated(dir,all,day){
 const folder=path.join(dir,'articles');fs.mkdirSync(folder,{recursive:true});const file=path.join(folder,day.slice(0,7)+'.json');
 const entries=all.filter(a=>a.origin==='gemini'&&a.date?.startsWith(day.slice(0,7)));
 fs.writeFileSync(file+'.tmp',JSON.stringify(entries,null,2)+'\n');fs.renameSync(file+'.tmp',file);
}
