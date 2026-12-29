import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {bookItems} from '../scripts/book-sources.mjs';
test('book source requires verified rights and links to chapter',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'bhakti-test-'));
 try{fs.writeFileSync(path.join(dir,'book.txt'),'CHAPTER I\n'+'A public domain passage. '.repeat(20));fs.writeFileSync(path.join(dir,'books.json'),JSON.stringify([{slug:'test-book',title:'Test',textFile:'book.txt',rightsStatus:'verified',license:'Public domain',rightsEvidence:['https://example.org']},{slug:'unknown',title:'Unknown',rightsStatus:'unknown'}]));const items=bookItems(dir,'https://example.org');assert.equal(items.length,1);assert.equal(items[0].url,'https://example.org/library/test-book/chapter-1/')}finally{fs.rmSync(dir,{recursive:true,force:true})}
});
