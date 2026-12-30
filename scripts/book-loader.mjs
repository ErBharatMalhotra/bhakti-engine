import fs from 'node:fs';
import path from 'node:path';

export function mantraBlocks(text) {
  return text.trim().split(/\n\s*\n/).map(text => {
    const number = text.match(/॥\s*([०-९]+)\s*॥/)?.[1];
    const id = number ? Number([...number].map(c=>String('०१२३४५६७८९'.indexOf(c))).join('')) : null;
    return {text, number, id};
  });
}

export function versePassages(text, triple=false, bare=false, dotted=false) {
  const re=bare
    ? /[।॥]{1,2}\s*(?:([०-९0-9]+)\s*[-–.]\s*([०-९0-9]+)\s*[-–.]\s*)?([०-९0-9]+)\s*[।॥]{1,2}|(?<=\s)([०-९0-9]+)[।॥](?=\s*$)|[।॥]\s*[०-९0-9]+,[०-९0-9]+\.[०-९0-9]+(?=\s|$)|(?<=\s)[०-९0-9]+(?=[ \t]*$)/gm
    : triple
    ? /[।॥]{1,2}\s*(?:([०-९0-9]+)\s*[-–.]\s*([०-९0-9]+)\s*[-–.]\s*)?([०-९0-9]+)\s*[।॥]{1,2}/g
    : /॥\s*([०-९0-9]+)\s*[-–]\s*([०-९0-9]+)\s*॥/g;
  // Some editions print chapter and verse numbers separated by a dot.
  // Opt in per edition so published verse anchors retain their existing IDs.
  const markers = triple && dotted
    ? new RegExp(re.source + String.raw`|[।॥]{1,2}\s*[०-९0-9]+\.[०-९0-9]+\s*[।॥]{1,2}`, re.flags)
    : re;
  const parts=[];let start=0;
  const number=s=>Number(s.replace(/[०-९]/g,c=>String('०१२३४५६७८९'.indexOf(c))));
  for(const m of text.matchAll(markers)){
    // Some source chapters repeat printed verse numbers. Use the stanza's
    // position for permanent anchors while retaining the source text verbatim.
    parts.push({chapter:triple?(m[2]?number(m[2]):null):number(m[1]),id:triple?parts.length+1:number(m[2]),text:text.slice(start,m.index+m[0].length)});
    start=m.index+m[0].length;
  }
  if(start<text.length)parts.push({text:text.slice(start)});
  return parts;
}

export function loadChapters(book, dir) {
  if (!/^[a-z0-9-]+\.txt$/.test(book.textFile || '')) return [];
  let raw = fs.readFileSync(path.join(dir, book.textFile), 'utf8').replace(/\r/g, '');
  if (book.format === 'facsimile') {
    return [...raw.matchAll(/^@@SCAN (\d+)$/gm)].map(m=>({
      title:'स्कैन पृष्ठ '+Number(m[1]),chapterId:Number(m[1]),scanPage:Number(m[1]),text:'स्कैन पृष्ठ '+Number(m[1])
    }));
  }
  if (book.format === 'numbered-poems') {
    return [...raw.matchAll(/^@@POEM (\d+) (\d+) (\d+) ([^\n]+)\n([\s\S]*?)(?=^@@POEM |$(?![\s\S]))/gm)].map(m=>({
      title:book.poemLabel?book.poemLabel+' · '+m[1]+' · '+m[4]:'पद '+m[1]+' · '+m[4], text:m[5].trim(),
      chapterId:book.stablePoemIds?Number(m[1]):undefined,
      sourcePages:Number(m[3])?[{page:Number(m[2]),revision:m[3]}]:[]
    })).filter(c=>c.text);
  }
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
  if (book.format === 'source-chapters') {
    return [...raw.matchAll(/^@@PAGE (\d+) (\d+)\n([\s\S]*?)(?=^@@PAGE |$(?![\s\S]))/gm)].map(m=>({
      title:book.chapterTitlesById?.[m[1]] || book.chapterTitles?.[Number(m[1])-1] || 'अध्याय '+m[1],
      chapterId:book.stableChapterIds?Number(m[1]):undefined,
      text:m[3].trim(),sourcePages:[{page:book.sourcePageLabelsById?.[m[1]]||Number(m[1]),revision:m[2],url:book.sourceUrlsById?.[m[1]]}]
    }));
  }
  if (book.format === 'page-groups') {
    const pages=[...raw.matchAll(/^@@PAGE (\d+) (\d+)\n([\s\S]*?)(?=^@@PAGE |$(?![\s\S]))/gm)];
    const groups=new Map();
    for(const m of pages){
      const page=Number(m[1]), group=Math.floor((page-1)/10);
      if(!groups.has(group))groups.set(group,{title:'मूल पद · स्कैन पृष्ठ '+(group*10+1)+'–'+(group*10+10),parts:[],sourcePages:[]});
      const g=groups.get(group);
      g.parts.push(m[3].trim());g.sourcePages.push({page,revision:m[2]});
    }
    const chapters=[...groups.entries()].map(([group,g])=>{
      const chapterId=book.pageGroupIds?.[group];
      if(book.pageGroupIds&&(!Number.isSafeInteger(chapterId)||chapterId<1))throw Error('Missing permanent page group ID: '+book.slug+' / '+group);
      return {title:g.title,text:g.parts.join('\n\n'),sourcePages:g.sourcePages,chapterId};
    });
    if(book.poemIndexFile){
      if(!/^[a-z0-9-]+\.json$/.test(book.poemIndexFile))throw Error('Invalid poem index path');
      const rows=JSON.parse(fs.readFileSync(path.join(dir,book.poemIndexFile),'utf8'));
      if(!Array.isArray(rows))throw Error('Invalid poem index');
      const ids=new Set();
      for(const r of rows){
        if(!Number.isSafeInteger(r.number)||r.number<1||r.number>=100000||ids.has(r.number)||
          !Number.isSafeInteger(r.page)||r.page<1||!/^\d+$/.test(String(r.revision))||
          typeof r.title!=='string'||typeof r.text!=='string'||!r.text.trim())throw Error('Invalid poem record');
        ids.add(r.number);
        chapters.push({title:'पद '+r.number+' · '+r.title,text:r.text,chapterId:100000+r.number,
          supplemental:true,sourcePages:[{page:r.page,revision:r.revision}]});
      }
    }
    return chapters;
  }
  if (book.format === 'numbered-sections') {
    raw = raw.split(/\*\*\* END OF (?:THE|THIS) PROJECT GUTENBERG/i)[0];
    const marks = [...raw.matchAll(/^SECTION ([IVXLCDM]+)\.[ \t]*$/gm)];
    return marks.map((m, i) => ({
      title: 'Section ' + m[1] + ' · ' + (i+1),
      text: raw.slice(m.index + m[0].length, marks[i+1]?.index ?? raw.length).trim()
    })).filter(c => c.text.length > 0);
  }
  if (book.format === 'chapter-sections' || book.format === 'section-sections' || book.format === 'gutenberg-groups') {
    const start=raw.match(/\*\*\* START OF (?:THE|THIS) PROJECT GUTENBERG[^\n]*\*\*\*/i);
    if(start) raw=raw.slice(start.index+start[0].length);
    raw=raw.split(/\*\*\* END OF (?:THE|THIS) PROJECT GUTENBERG/i)[0].trim();
    if(book.bodyStart){const at=raw.indexOf(book.bodyStart);if(at<0)throw Error('Missing source start: '+book.slug);raw=raw.slice(at)}
    if(book.format!=='gutenberg-groups'){
      const upper=book.format==='section-sections'?/^[ \t]*SECTION ([IVXLCDM]+)(?:\.|(?=[ \t]*$))[^\n]*$/gm:/^[ \t]*CHAPTER ([IVXLCDM]+)(?:\.|(?=[ \t]*$))[^\n]*$/gm;
      const mixed=book.format==='section-sections'?/^[ \t]*Section ([IVXLCDM]+)(?:\.|(?=[ \t]*$))[^\n]*$/gm:/^[ \t]*Chapter ([IVXLCDM]+)(?:\.|(?=[ \t]*$))[^\n]*$/gm;
      let marks=[...raw.matchAll(upper)];
      if(marks.length<3)marks=[...raw.matchAll(mixed)];
      if(book.bodyHeading){
        const at=raw.indexOf(book.bodyHeading);
        if(at<0)throw Error('Missing body heading: '+book.slug);
        const i=marks.findLastIndex(m=>m.index<at);
        if(i<0)throw Error('Missing section before body heading: '+book.slug);
        marks=marks.slice(i);
      }
      const chunks=marks.map((m,i)=>({title:(book.format==='section-sections'?'Section ':'Chapter ')+m[1]+' · '+(i+1),
        text:raw.slice(m.index+m[0].length,marks[i+1]?.index??raw.length).trim()}));
      const first=chunks.findIndex(c=>c.text.length>=250);
      return first<0?[]:chunks.slice(first);
    }
    const parts=raw.split(/\n\s*\n/);
    const groups=[];let current='';
    for(const part of parts){
      if(current.length>=12000){groups.push(current);current=''}
      current+=(current?'\n\n':'')+part;
    }
    if(current)groups.push(current);
    return groups.map((text,i)=>({title:book.title+' · Reading section '+(i+1),text}));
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
