import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {bookItems} from '../scripts/book-sources.mjs';
test('generation uses permanent chapter IDs for source chapters',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'bhakti-source-'));
 try{
  fs.writeFileSync(path.join(dir,'book.txt'),'@@PAGE 42 123\n'+'मूल पाठ '.repeat(60));
  fs.writeFileSync(path.join(dir,'books.json'),JSON.stringify([{slug:'test',title:'Test',textFile:'book.txt',format:'source-chapters',stableChapterIds:true,rightsStatus:'verified',license:'Public domain',rightsEvidence:['https://example.org']}]));
  assert.equal(bookItems(dir,'https://example.org')[0].url,'https://example.org/library/test/chapter-42/');
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
});
