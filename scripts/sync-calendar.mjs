import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadEnv} from './gemini.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');loadEnv(root);
const dir=path.resolve(root,process.env.BHAKTI_CONTENT_DIR||'../bhakti-content');
export function parseCalendar(text,sourceUrl){
 const unfolded=text.replace(/\r?\n[ \t]/g,'');const events=[];
 for(const m of unfolded.matchAll(/BEGIN:VEVENT\r?\n([\s\S]*?)END:VEVENT/g)){
  const block=m[1];const date=block.match(/^DTSTART;VALUE=DATE:(\d{4})(\d{2})(\d{2})\s*$/m);const title=block.match(/^SUMMARY(?:;[^:]*)?:(.*)$/m)?.[1]?.trim().replace(/\\n/gi,' ').replace(/\\([,;\\])/g,'$1');
  if(!date||!title||title.length>200)continue;
  const iso=date[1]+'-'+date[2]+'-'+date[3];const d=new Date(iso+'T00:00:00Z');if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==iso)continue;
  events.push({date:iso,title,sourceUrl,verified:true});
 }
 return events;
}
async function main(){
 if(process.env.CALENDAR_FEED_VERIFIED!=='true'||!process.env.CALENDAR_ICS_URL){console.log('No verified calendar feed configured.');return}
 const url=new URL(process.env.CALENDAR_ICS_URL);if(url.protocol!=='https:'||url.username||url.password)throw Error('Calendar feed must be public HTTPS');
 try{const r=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(25000)});if(!r.ok)throw Error('HTTP '+r.status);const text=await r.text();if(text.length>5000000||!text.includes('BEGIN:VCALENDAR'))throw Error('Invalid calendar');const events=parseCalendar(text,url.href);if(!events.length)throw Error('No supported all-day events');const f=path.join(dir,'events.json');fs.writeFileSync(f+'.tmp',JSON.stringify(events,null,2)+'\n');fs.renameSync(f+'.tmp',f);console.log('Calendar events:',events.length)}catch(e){console.warn('Calendar retained:',e.message)}
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))await main();
