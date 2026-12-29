import fs from 'node:fs';
import path from 'node:path';

export function mantraBlocks(text) {
  return text.trim().split(/\n\s*\n/).map(text => {
    const number = text.match(/॥\s*([०-९]+)\s*॥/)?.[1];
    const id = number ? Number([...number].map(c=>String('०१२३४५६७८९'.indexOf(c))).join('')) : null;
    return {text, number, id};
  });
}

export function loadChapters(book, dir) {
  if (!/^[a-z0-9-]+\.txt$/.test(book.textFile || '')) return [];
  let raw = fs.readFileSync(path.join(dir, book.textFile), 'utf8').replace(/\r/g, '');
  if (book.format === 'plain-text') {
    const text = raw.trim();
    return text ? [{title: book.title, text}] : [];
  }
  if (book.format === 'verse-groups') {
    const verses = raw.trim().split(/\n\s*\n/).map(s => s.trim()).filter(Boolean);
    const groups = [];
    for (let i = 0; i < verses.length; i += 20) {
      groups.push({title: book.title + ' · पाठ समूह ' + (groups.length + 1),
        text: verses.slice(i, i + 20).join('\n\n')});
    }
    return groups;
  }
  if (book.format === 'numbered-sections') {
    raw = raw.split(/\*\*\* END OF (?:THE|THIS) PROJECT GUTENBERG/i)[0];
    const marks = [...raw.matchAll(/^SECTION ([IVXLCDM]+)\.[ \t]*$/gm)];
    return marks.map((m, i) => ({
      title: 'Section ' + m[1] + ' · ' + (i+1),
      text: raw.slice(m.index + m[0].length, marks[i+1]?.index ?? raw.length).trim()
    })).filter(c => c.text.length > 0);
  }
  if (book.format === 'mahabharata-sections') {
    raw = raw.split(/\*\*\* END OF (?:THE|THIS) PROJECT GUTENBERG/i)[0];
    const marks = [...raw.matchAll(/^SECTION ([IVXLCDM]+)[ \t]*$/gm)];
    const books = [...raw.matchAll(/^BOOK (\d+)[ \t]*$/gm)];
    let bi = -1;
    return marks.map((m, i) => {
      while (bi + 1 < books.length && books[bi + 1].index < m.index) bi++;
      return {title: 'Book ' + (books[bi]?.[1] || '?') + ' · Section ' + m[1],
        text: raw.slice(m.index + m[0].length, Math.min(marks[i+1]?.index ?? raw.length, books[bi+1]?.index ?? raw.length)).trim()};
    }).filter(c => c.text.length > 0);
  }
  raw = raw.split(/\*\*\* END OF THE PROJECT GUTENBERG EBOOK/i)[0];
  const start = raw.search(/^BOOK I[.(]/m);
  const source = start >= 0 ? raw.slice(start) : raw;
  const re = start >= 0 ? /^[ \t]*Canto ([IVXLC]+)\.[ \t]*(.+)$/gm : /^[ \t]*CHAPTER ([IVX]+)[ \t]*$/gm;
  const matches = [...source.matchAll(re)];
  let bookNo = 0;
  return matches.map((m, i) => {
    if (m[1] === 'I') bookNo++;
    return {title: start >= 0 ? 'Book ' + bookNo + ' · Canto ' + m[1] + '. ' + m[2] : 'Chapter ' + m[1],
      text: source.slice(m.index + m[0].length, matches[i+1]?.index ?? source.length).trim()};
  });
}
