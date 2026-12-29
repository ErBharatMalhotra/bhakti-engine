import {loadChapters, mantraBlocks} from './book-loader.mjs';

export function renderBooks(books, content, {put, page, heading, esc}) {
  for (const b of books) {
    const u = '/library/' + b.slug + '/';
    const chapters = loadChapters(b, content);
    if (!chapters.length) continue;
    const gutenberg = /^https:\/\/(www\.)?gutenberg\.org\//.test(b.sourceUrl || '');
    const notice = gutenberg ? '<p>Project Gutenberg edition · <a href="https://www.gutenberg.org/policy/license.html">License</a>. भारत सहित अपने देश में लागू अधिकारों की जाँच करें।</p>' : '';
    const credit = '<p>लेखक / अनुवादक · ' + esc(b.author) + '</p><p>' + esc(b.license) + '</p><p><a href="' + esc(/^https:\/\//.test(b.sourceUrl) ? b.sourceUrl : '#') + '">मूल स्रोत और संस्करण</a></p>';
    const download = b.textFile ? '<p><a download href="/downloads/' + esc(b.textFile) + '">मूल पाठ डाउनलोड</a></p>' : '';
    // Downloads are copied as files by the build so that HTML escaping cannot alter the text.
    if (b.textFile) {
      const {readFileSync} = fsModule;
      const {join} = pathModule;
      put('downloads/' + b.textFile, readFileSync(join(content, b.textFile)));
    }
    const links = chapters.map((c, i) => '<li><a href="' + u + 'chapter-' + (i+1) + '/">' + esc(c.title) + '</a></li>').join('');
    put('library/' + b.slug + '/index.html', page(b.title, b.author, u, heading(b.title, b.author) + '<div class="reader">' + credit + download + notice + '<h2>अध्याय और पाठ</h2><ol>' + links + '</ol></div>'));
    chapters.forEach((c, i) => {
      const cu = u + 'chapter-' + (i+1) + '/';
      const text = b.mantraIndex ? mantraBlocks(c.text).map(v => v.id ? '<span id="mantra-' + v.id + '">' + esc(v.text) + '</span>' : esc(v.text)).join('\n\n') : esc(c.text);
      const body = '<article class="reader"><a href="' + u + '">← पुस्तक सूची</a><h1>' + esc(c.title) + '</h1><p class="readingmeta">' + esc(b.title) + '</p><div class="booktext">' + text + '</div>' + credit + notice + '<p>' + (i ? '<a href="' + u + 'chapter-' + i + '/">← पिछला अध्याय</a> ' : '') + (i+1 < chapters.length ? '<a href="' + u + 'chapter-' + (i+2) + '/">अगला अध्याय →</a>' : '') + '</p></article>';
      put('library/' + b.slug + '/chapter-' + (i+1) + '/index.html', page(b.title + ' — ' + c.title, b.author, cu, body));
    });
  }
}
import * as fsModule from 'node:fs';
import * as pathModule from 'node:path';
