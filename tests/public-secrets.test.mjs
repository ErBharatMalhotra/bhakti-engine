import test from 'node:test';
import assert from 'node:assert/strict';
import {isWebp,inspectText} from '../scripts/audit-public-secrets.mjs';
test('public scan audit skips validated WebP data and detects plaintext credentials',()=>{
  const image=Buffer.alloc(16);
  image.write('RIFF',0);image.writeUInt32LE(8,4);image.write('WEBP',8);
  const encoded=image.toString('base64');
  const key='AI'+'za'+'A'.repeat(35);
  assert.equal(isWebp(encoded),true);
  assert.equal(isWebp(key),false);
  assert.equal(inspectText(JSON.stringify({1:encoded}),true),false);
  assert.equal(inspectText(JSON.stringify({1:key}),true),true);
  assert.equal(inspectText('key='+key),true);
});
