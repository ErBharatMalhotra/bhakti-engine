import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {loadChapters} from '../scripts/book-loader.mjs';

test('individual source poems retain permanent IDs and citations alongside page groups',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'bhakti-pads-'));
 try{
  fs.writeFileSync(path.join(dir,'book.txt'),'@@PAGE 95 123\nमूल पाठ\n');
  fs.writeFileSync(path.join(dir,'pads.json'),JSON.stringify([{number:17,page:95,revision:123,title:'मूल पद',text:'मूल पाठ'}]));
  const book={format:'page-groups',textFile:'book.txt',poemIndexFile:'pads.json',pageGroupIds:{9:10}};
  const c=loadChapters(book,dir);
  assert.equal(c[0].chapterId,10);
  assert.equal(c[1].chapterId,100017);
  assert.deepEqual(c[1].sourcePages,[{page:95,revision:123}]);
  fs.writeFileSync(path.join(dir,'pads.json'),JSON.stringify([{number:0,page:95,revision:123,title:'x',text:'x'}]));
  assert.throws(()=>loadChapters(book,dir),/Invalid poem record/);
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
});

