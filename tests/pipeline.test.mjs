import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
test('generation publishes a validated article using a mocked Gemini response',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'bhakti-pipeline-'));
 try{
  const put=(f,v)=>fs.writeFileSync(path.join(dir,f),typeof v==='string'?v:JSON.stringify(v));
  put('sources.json',[{id:'books',name:'Book',type:'local-books',enabled:true,allowProcessing:true}]);put('articles.json',[]);
  put('books.json',[{slug:'test',title:'Test',textFile:'test.txt',rightsStatus:'verified',license:'Public domain',rightsEvidence:['https://example.org']}]);
  put('test.txt','CHAPTER I\n'+'An original public domain passage. '.repeat(20));
  const run=spawnSync(process.execPath,['--import',pathToFileURL(path.join(root,'tests/mock-gemini.mjs')).href,'scripts/generate.mjs'],{cwd:root,encoding:'utf8',env:{...process.env,CI:'true',BHAKTI_CONTENT_DIR:dir,GEMINI_API_KEY:'test-only',GEMINI_MODELS:'gemini-2.5-flash-lite',DAILY_ARTICLES:'1',MAX_API_ATTEMPTS:'2',SITE_BASE:'https://example.org'},timeout:30000});
  assert.equal(run.status,0,run.stderr);const shard=fs.readdirSync(path.join(dir,'articles'))[0];const a=JSON.parse(fs.readFileSync(path.join(dir,'articles',shard),'utf8'));assert.equal(a.length,1,run.stdout);assert.equal(a[0].status,'published');assert.equal(a[0].sources[0].url,'https://example.org/library/test/chapter-1/');
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
});
