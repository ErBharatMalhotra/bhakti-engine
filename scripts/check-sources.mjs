import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadEnv} from './gemini.mjs';
import {parseFeed,decode} from './generate.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');loadEnv(root);
const dir=path.resolve(root,process.env.BHAKTI_CONTENT_DIR||'../bhakti-content');
const sources=JSON.parse(fs.readFileSync(path.join(dir,'sources.json'),'utf8')).filter(s=>s.enabled&&s.allowProcessing);
for(const s of sources){try{const r=await fetch(s.url,{signal:AbortSignal.timeout(25000)});if(!r.ok)throw Error('HTTP '+r.status);const items=parseFeed(await r.text());console.log(s.id,'items:',items.length,'final host:',new URL(r.url).hostname);const match=items.find(x=>/temple|pilgrim|heritage|culture|festival|hindu|spiritual|sanskrit|yoga|मंदिर|संस्कृति|पर्व|तीर्थ|धार्मिक/i.test(x.title));if(match){const u=new URL(match.url);if(u.hostname.replace(/^www\./,'')!==s.allowedHost.replace(/^www\./,''))throw Error('Host mismatch');const h=await (await fetch(u,{signal:AbortSignal.timeout(25000)})).text();const fragment=h.match(/<div class="BackgroundRelease">([\s\S]*?)(?:<div|<\/div>)/i)?.[1];console.log('candidate:',match.title,'extracted chars:',decode(fragment||'').length)}}catch(e){console.error(s.id,e.message);process.exitCode=1}}
