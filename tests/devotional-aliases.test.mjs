import test from 'node:test';
import assert from 'node:assert/strict';
import {searchAliases} from '../scripts/devotional-aliases.mjs';
test('devotional aliases cover common romanized searches',()=>{
 assert.match(searchAliases('शिव स्तोत्रम्'),/mahadev/);
 assert.match(searchAliases('हनुमान चालीसा'),/hanuman/);
 assert.equal(searchAliases('अज्ञात पुस्तक'),'');
});
