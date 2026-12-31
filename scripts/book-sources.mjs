import fs from 'node:fs';
import path from 'node:path';
import {loadChapters} from './book-loader.mjs';

export function bookItems(dir, base) {
  const books = JSON.parse(fs.readFileSync(path.join(dir, 'books.json'), 'utf8'));
  const out = [];
  for (const b of books) {
    if (b.rightsStatus !== 'verified' || !b.license || !Array.isArray(b.rightsEvidence) ||
        !b.rightsEvidence.length || !/^[a-z0-9-]+$/.test(b.slug) ||
        !/^[a-z0-9-]+\.txt$/.test(b.textFile || '')) continue;
    loadChapters(b, dir).forEach((c, i) => {
      const summary = c.text.slice(0, 2800).replace(/\s+/g, ' ');
      if (summary.length >= 200) out.push({title: b.title + ' · ' + c.title,
        url: base + '/library/' + b.slug + '/chapter-' + (c.chapterId ?? i+1) + '/',
        summary, bookSource: b.sourceUrl});
    });
  }
  return out;
}
