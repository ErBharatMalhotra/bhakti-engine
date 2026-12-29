import test from 'node:test';
import assert from 'node:assert/strict';
import {modelList,Gemini} from '../scripts/gemini.mjs';
import {parseFeed,validArticle,decode} from '../scripts/generate.mjs';
test('model list excludes aliases and duplicates',()=>assert.deepEqual(modelList('gemini-2.5-flash,gemini-flash-latest,gemini-2.5-flash'),['gemini-2.5-flash']));
test('feed parsing decodes entities and rejects insecure links',()=>{const x=parseFeed('<rss><item><title>A &amp; B</title><link>https://example.org/1</link><description><![CDATA[<p>Hello</p>]]></description></item><item><title>X</title><link>http://bad</link></item></rss>');assert.equal(x.length,1);assert.equal(x[0].title,'A & B');assert.equal(x[0].summary,'Hello')});
test('article requires approval, supported evidence and substantial paragraphs',()=>{const a={title:'भक्ति की जानकारी',category:'Bhakti',approved:true,supported:true,paragraphs:Array(3).fill('यह एक उदाहरण के रूप में लिखा गया पर्याप्त लंबा अनुच्छेद है।'),evidence:'verified source phrase'};assert.equal(validArticle(a,{title:'verified source phrase',summary:''}),true);assert.equal(validArticle({...a,approved:false},{title:'verified source phrase'}),false);assert.equal(validArticle(a,{title:'other',summary:''}),false)});
test('missing key and exhausted budget fail closed',async()=>{await assert.rejects(new Gemini({key:''}).json('x',{}),/key missing/);await assert.rejects(new Gemini({key:'test',max:0}).json('x',{}),/budget/)});
test('decode handles entities without executing markup',()=>assert.equal(decode('<b>Namaste</b> &amp; &#x915;'),'Namaste & क'));
