import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {makeBloom} from '../scripts/search-bloom.mjs';

test('browser verse filter never excludes indexed substrings',()=>{
 const source=fs.readFileSync(new URL('../assets/site.js',import.meta.url),'utf8');
 const fn=source.slice(source.indexOf('function mayContainVerse'),source.indexOf('const q='));
 const mayContain=vm.runInNewContext(fn+';mayContainVerse',{atob});
 const entries=[{title:'रामायण',text:'धर्मक्षेत्रे कुरुक्षेत्रे ॥ १ ॥'},{title:'Test',text:'A sample verse'}];
 const bloom=makeBloom(entries);
 for(const e of entries){
  const s=(e.title+' '+e.text).toLowerCase();
  for(let i=0;i<s.length;i++)for(let n=3;n<Math.min(15,s.length-i+1);n++)
   assert.equal(mayContain(bloom,s.slice(i,i+n)),true);
 }
 assert.equal(mayContain(bloom,'xyz-not-present'),false);
});
