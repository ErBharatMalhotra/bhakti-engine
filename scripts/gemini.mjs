import fs from 'node:fs';
import path from 'node:path';
export function loadEnv(root){const f=path.join(root,'.env');if(!fs.existsSync(f))return;for(const line of fs.readFileSync(f,'utf8').split(/\r?\n/)){const m=line.match(/^([A-Z_][A-Z0-9_]*)=(.*)$/);if(m&&!process.env[m[1]])process.env[m[1]]=m[2].trim().replace(/^(['"])(.*)\1$/,'$2')}}
export function modelList(s){return [...new Set((s||'gemini-3.5-flash-lite,gemini-3.1-flash-lite').split(',').map(x=>x.trim()).filter(x=>/^gemini-[a-z0-9.-]+$/.test(x)&&!x.includes('latest')&&!x.includes('preview')))]}
export class Gemini {
 constructor({key=process.env.GEMINI_API_KEY,models=modelList(process.env.GEMINI_MODELS),max=Number(process.env.MAX_API_ATTEMPTS||50),fetcher=fetch}={}){this.key=key;this.models=models;this.max=Math.min(200,Math.max(0,max||0));this.fetcher=fetcher;this.attempts=0;this.blocked=new Map();this.usage={};this.last=0}
 async json(system,data){if(!this.key)throw Error('Gemini key missing');for(const model of this.models){if(this.attempts>=this.max)break;if((this.blocked.get(model)||0)>Date.now())continue;
  const wait=1500-(Date.now()-this.last);if(wait>0)await new Promise(r=>setTimeout(r,wait));this.attempts++;this.last=Date.now();let res;
  try{res=await this.fetcher('https://generativelanguage.googleapis.com/v1beta/models/'+model+':generateContent',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':this.key},body:JSON.stringify({systemInstruction:{parts:[{text:system}]},contents:[{role:'user',parts:[{text:JSON.stringify(data)}]}],generationConfig:{responseMimeType:'application/json',temperature:0.4}}),signal:AbortSignal.timeout(45000)});}catch{this.blocked.set(model,Date.now()+60000);continue}
  if(!res.ok){const body=await res.text();if(res.status===401||res.status===403)throw Error('Gemini authentication or permission failed');const daily=/per.?day|daily|requestsperday/i.test(body);this.blocked.set(model,Date.now()+(daily?86400000:60000));continue}
  const body=await res.json();this.usage[model]=(this.usage[model]||0)+1;const raw=body.candidates?.[0]?.content?.parts?.map(p=>p.text||'').join('')||'';
  try{return JSON.parse(raw.trim())}catch{this.blocked.set(model,Date.now()+1000)}
 }throw Error('No eligible Gemini slot or attempt budget remaining')}
}
