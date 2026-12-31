import test from 'node:test';
import assert from 'node:assert/strict';
import {languageCollections} from '../scripts/library-collections.mjs';
test('language collections preserve all editions and handle unknown languages',()=>{
 const groups=languageCollections([{language:'mr'},{language:'mr'},{language:'hi'},{language:'unknown'}]);
 assert.equal(groups.find(g=>g.code==='mr').books.length,2);
 assert.equal(groups.find(g=>g.code==='und').books.length,1);
 assert.equal(groups.reduce((n,g)=>n+g.books.length,0),4);
});
