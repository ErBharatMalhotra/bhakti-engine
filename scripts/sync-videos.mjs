import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadEnv} from './gemini.mjs';
import {decode} from './generate.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');loadEnv(root);
const dir=path.resolve(root,process.env.BHAKTI_CONTENT_DIR||'../bhakti-content');
const ids=(process.env.YOUTUBE_CHANNEL_IDS||'').split(',').map(x=>x.trim()).filter(x=>/^UC[\w-]{22}$/.test(x));
if(!ids.length){console.log('No YouTube channels configured.');process.exit(0)}
const dest=path.join(dir,'videos.json');const old=JSON.parse(fs.readFileSync(dest,'utf8'));let fresh=[];
for(const id of ids){try{const r=await fetch('https://www.youtube.com/feeds/videos.xml?channel_id='+id,{signal:AbortSignal.timeout(25000)});if(!r.ok)throw Error('HTTP '+r.status);const xml=await r.text();if(xml.length>2000000)throw Error('Feed too large');for(const m of xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)){const video=m[1].match(/<yt:videoId>([\w-]{11})<\/yt:videoId>/)?.[1];const title=decode(m[1].match(/<title>([\s\S]*?)<\/title>/)?.[1]||'');if(video&&title)fresh.push({id:video,title,channelId:id})}}catch(e){console.warn('YouTube feed skipped',id,e.message);fresh.push(...old.filter(v=>v.channelId===id))}}
const keep=old.filter(v=>!ids.includes(v.channelId));const combined=[...new Map([...fresh,...keep].map(v=>[v.id,v])).values()];fs.writeFileSync(dest,JSON.stringify(combined,null,2)+'\n');
