import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {renderBooks} from '../scripts/books.mjs';

test('facsimile OCR is indexed, escaped and linked to its source page',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'bhakti-ocr-test-'));
 try{
  fs.mkdirSync(path.join(dir,'scans','sample'),{recursive:true});
  fs.mkdirSync(path.join(dir,'ocr'));
  fs.writeFileSync(path.join(dir,'sample.txt'),'@@SCAN 1\n');
  fs.writeFileSync(path.join(dir,'scans','sample','1.webp'),Buffer.from('image'));
  fs.writeFileSync(path.join(dir,'ocr','sample.json'),JSON.stringify({1:'A <script> prayer'}));
  const pages=new Map();
  const book={slug:'sample',title:'Sample',author:'Author',format:'facsimile',scanDirectory:'sample',textFile:'sample.txt',scanSections:[{title:'Ganapati',scanPage:1}],ocrFile:'ocr/sample.json',ocrSourceUrl:'https://archive.org/details/sample'};
  const opts={out:dir,put:(p,s)=>pages.set(p,s),page:(_t,_d,_u,b)=>b,heading:()=>'',esc:s=>String(s??'').replaceAll('<','&lt;').replaceAll('>','&gt;')};
  renderBooks([book],dir,opts);
  assert.match(pages.get('library/sample/index.html'),/chapter-1\/">Ganapati/);
  assert.throws(()=>renderBooks([{...book,scanSections:[{title:'Invalid',scanPage:2}]}],dir,opts),/Invalid scan section/);
  const page=pages.get('library/sample/chapter-1/index.html');
  assert.match(page,/OCR/);assert.match(page,/&lt;script&gt;/);
  assert.equal(JSON.parse(pages.get('assets/search/ocr-sample.json'))[0].url,'/library/sample/chapter-1/');
  assert.throws(()=>renderBooks([{...book,ocrFile:'../secret.json'}],dir,opts),/Invalid OCR source/);
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
});

