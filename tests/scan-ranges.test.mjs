import test from 'node:test';
import assert from 'node:assert/strict';
import {scanRanges} from '../scripts/scan-ranges.mjs';
test('scan sections partition pages through the next section boundary',()=>{
 const r=scanRanges([{title:'A',scanPage:2},{title:'B',scanPage:4}],[1,2,3,4,5]);
 assert.deepEqual(r.map(s=>s.pages),[[2,3],[4,5]]);
 assert.throws(()=>scanRanges([{title:'A',scanPage:4},{title:'B',scanPage:2}],[1,2,3,4]));
});
