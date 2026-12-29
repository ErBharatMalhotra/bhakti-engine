import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
test('build includes archived URLs in links and sitemap without individual HTML files',()=>{
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'bhakti-build-'));
 try{
  const engine=path.join(tmp,'engine'),content=path.join(tmp,'content');fs.mkdirSync(engine);fs.mkdirSync(content);
  for(const f of ['scripts','assets','edge'])fs.cpSync(path.join(root,f),path.join(engine,f),{recursive:true});
  const put=(f,v)=>fs.writeFileSync(path.join(content,f),JSON.stringify(v));
  put('articles.json',[{slug:'old-story',origin:'gemini',date:'2020-01-01',status:'published',category:'Bhakti',title:'पुराना लेख',paragraphs:['एक पुराना लेख यहाँ पढ़ें।']}]);
  for(const f of ['books.json','events.json','videos.json'])put(f,[]);
  const r=spawnSync(process.execPath,['scripts/build.mjs'],{cwd:engine,env:{...process.env,BHAKTI_CONTENT_DIR:content},encoding:'utf8'});assert.equal(r.status,0,r.stderr);
  const out=path.join(engine,'dist'),url='/read/2020/01/old-story/';
  assert.ok(!fs.existsSync(path.join(out,'read/2020/01/old-story/index.html')));
  assert.ok(fs.readFileSync(path.join(out,'sitemap.xml'),'utf8').includes(url));
  assert.ok(fs.readFileSync(path.join(out,'archive/2020-01/index.html'),'utf8').includes(url));
  assert.ok(fs.existsSync(path.join(out,'_worker.js')));
 }finally{fs.rmSync(tmp,{recursive:true,force:true})}
});
