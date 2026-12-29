import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHybrid,articleUrl,bucket} from '../scripts/hybrid.mjs';
import worker from '../edge/worker.js';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
test('permanent URLs survive transition from static to archived HTML',async()=>{
 const out=fs.mkdtempSync(path.join(os.tmpdir(),'bhakti-hybrid-'));
 try{
  const a={origin:'gemini',date:'2026-12-10',slug:'test-story'};const url=articleUrl(a);
  let h=createHybrid(out,root,2026);h.put(url.slice(1)+'index.html','<h1>Same article</h1>');h.finish();assert.ok(fs.existsSync(path.join(out,url.slice(1),'index.html')));
  const archived=path.join(out,'archive-test');h=createHybrid(archived,root,2029);h.put(url.slice(1)+'index.html','<h1>Same article</h1>');h.put('library/test/chapter-26/index.html','<h1>Chapter</h1>');h.finish();
  assert.ok(h.virtual.has(url));assert.ok(!fs.existsSync(path.join(archived,url.slice(1),'index.html')));
  const env={ASSETS:{fetch:async req=>{const p=new URL(req.url).pathname;const f=path.join(archived,p.slice(1));return fs.existsSync(f)?new Response(fs.readFileSync(f),{headers:{'Content-Type':'application/json'}}):new Response('missing',{status:404})}}};
  const r=await worker.fetch(new Request('https://example.org'+url),env,{});assert.equal(r.status,200);assert.equal(await r.text(),'<h1>Same article</h1>');
  const b=await worker.fetch(new Request('https://example.org/library/test/chapter-26/'),env,{});assert.equal(await b.text(),'<h1>Chapter</h1>');
  const missing=await worker.fetch(new Request('https://example.org/read/2026/12/missing/'),env,{});assert.equal(missing.status,404);assert.ok(bucket('test-story')>=0);
 }finally{fs.rmSync(out,{recursive:true,force:true})}
});
