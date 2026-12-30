import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {loadChapters,versePassages} from '../scripts/book-loader.mjs';
import {createHybrid} from '../scripts/hybrid.mjs';

test('historical sections preserve book boundaries and omit distribution license', () => {
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'bhakti-library-'));
  try {
    fs.writeFileSync(path.join(dir,'test.txt'),'BOOK 1\nSECTION I\nFirst passage.\nBOOK 2\nSECTION I\nSecond passage.\n*** END OF THE PROJECT GUTENBERG EBOOK TEST ***\nLicense');
    const chapters=loadChapters({textFile:'test.txt',format:'mahabharata-sections'},dir);
    assert.equal(chapters.length,2);
    assert.equal(chapters[0].title,'Book 1 · Section I');
    assert.equal(chapters[1].title,'Book 2 · Section I');
    assert.equal(chapters[0].text,'First passage.');
    assert.equal(chapters[1].text,'Second passage.');
  } finally {fs.rmSync(dir,{recursive:true,force:true})}
});

test('verse groups retain original order and stable group sizes', () => {
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'bhakti-verses-'));
  try {
    fs.writeFileSync(path.join(dir,'test.txt'),Array.from({length:43},(_,i)=>'Verse '+i).join('\n\n'));
    const chapters=loadChapters({title:'Selection',textFile:'test.txt',format:'verse-groups'},dir);
    assert.equal(chapters.length,3);
    assert.equal(chapters[2].text,'Verse 40\n\nVerse 41\n\nVerse 42');
  } finally {fs.rmSync(dir,{recursive:true,force:true})}
});

test('worker cache version changes when archived content changes', () => {
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'bhakti-cache-'));
  try {
    fs.mkdirSync(path.join(dir,'edge'));
    fs.writeFileSync(path.join(dir,'edge','worker.js'),"const version='__BHAKTI_BUILD_VERSION__';");
    function build(text) {
      const out=path.join(dir,'out');
      const hybrid=createHybrid(out,dir,2026);
      hybrid.put('library/test/chapter-1/index.html',text);
      hybrid.finish();
      return fs.readFileSync(path.join(out,'_worker.js'),'utf8');
    }
    assert.equal(build('same'),build('same'));
    assert.notEqual(build('first'),build('second'));
  } finally {fs.rmSync(dir,{recursive:true,force:true})}
});

test('source chapters preserve page revisions and verse anchors', () => {
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'bhakti-source-'));
  try{
    fs.writeFileSync(path.join(dir,'test.txt'),'@@PAGE 1 123\nFirst ॥१-१॥\nSecond ॥१-२॥\n@@PAGE 2 456\nThird ॥२-१॥\n');
    const chapters=loadChapters({textFile:'test.txt',format:'source-chapters',chapterTitles:['First','Second']},dir);
    assert.equal(chapters.length,2);
    assert.equal(chapters[1].sourcePages[0].revision,'456');
    assert.deepEqual(versePassages(chapters[0].text).filter(v=>v.id).map(v=>v.id),[1,2]);
    assert.equal(versePassages(chapters[1].text)[0].chapter,2);
  }finally{fs.rmSync(dir,{recursive:true,force:true})}
});
test('numbered poems keep stable order and only link known source revisions',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'bhakti-poems-'));
 try {
  fs.writeFileSync(path.join(dir,'poems.txt'),'@@POEM 1 12 123 First\nOriginal text\n@@POEM 2 0 0 Second\nAnother text\n');
  const chapters=loadChapters({format:'numbered-poems',textFile:'poems.txt'},dir);
  assert.equal(chapters.length,2);
  assert.deepEqual(chapters[0].sourcePages,[{page:12,revision:'123'}]);
  assert.deepEqual(chapters[1].sourcePages,[]);
 } finally {fs.rmSync(dir,{recursive:true,force:true})}
});

test('numbered Marathi poems retain their source numbers as permanent IDs',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'bhakti-marathi-'));
 try {
  fs.writeFileSync(path.join(dir,'poems.txt'),'@@POEM 12 1 123 First\nFirst text\n@@POEM 15 2 124 Second\nSecond text\n');
  const chapters=loadChapters({format:'numbered-poems',textFile:'poems.txt',stablePoemIds:true,poemLabel:'अभंग'},dir);
  assert.deepEqual(chapters.map(c=>c.chapterId),[12,15]);
  assert.equal(chapters[0].title,'अभंग · 12 · First');
 } finally {fs.rmSync(dir,{recursive:true,force:true})}
});

test('page group IDs survive insertion of earlier scanned pages',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'bhakti-groups-'));
 try {
  fs.writeFileSync(path.join(dir,'pages.txt'),'@@PAGE 1 11\nFirst\n@@PAGE 11 12\nInserted\n@@PAGE 21 13\nLast\n');
  const book={format:'page-groups',textFile:'pages.txt',slug:'test',pageGroupIds:{0:1,1:3,2:2}};
  assert.deepEqual(loadChapters(book,dir).map(c=>c.chapterId),[1,3,2]);
  assert.throws(()=>loadChapters({...book,pageGroupIds:{0:1,2:2}},dir),/Missing permanent/);
 } finally {fs.rmSync(dir,{recursive:true,force:true})}
});

test('mixed Ramayana verse markers receive unique positional anchors',()=>{
 const verses=versePassages('First ।। २.१००.१ ।। Second ॥१-२९-२५॥ Third ॥१-२९-२५॥',true);
 assert.deepEqual(verses.filter(v=>v.id).map(v=>v.id),[1,2,3]);
});

test('bare Sanskrit markers and explicit chapter IDs are supported',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'bhakti-stable-'));
 try {
  fs.writeFileSync(path.join(dir,'source.txt'),'@@PAGE 3 44\nFirst १\nSecond २ ।\nThird ३।\n');
  const [c]=loadChapters({format:'source-chapters',textFile:'source.txt',stableChapterIds:true,chapterTitlesById:{3:'Third'}},dir);
  assert.equal(c.chapterId,3);
  assert.equal(c.title,'Third');
  assert.ok(versePassages(c.text,true,true).filter(v=>v.id).length>=2);
 } finally {fs.rmSync(dir,{recursive:true,force:true})}
});


test('dotted chapter and verse markers preserve source text without changing other editions', () => {
 const text='अथ योगानुशासनम् ॥ १.१ ॥\nयोगश्चित्तवृत्तिनिरोधः ॥ १.२ ॥';
 assert.equal(versePassages(text,true,true).filter(v=>v.id).length,0);
 const parts=versePassages(text,true,true,true);
 assert.deepEqual(parts.map(v=>v.id),[1,2]);
 assert.equal(parts.map(v=>v.text).join(''),text);
});
