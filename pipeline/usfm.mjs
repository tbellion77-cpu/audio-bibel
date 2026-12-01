// USFM → JSON (Buch → Kapitel → Verse). Aufruf: node pipeline/usfm.mjs [--stats] [--book JON]
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = join(HERE, 'source/deu1912');
const OUT = join(HERE, 'data/deu1912');

export function parseUsfm(raw) {
  const book = { id: '', name: '', chapters: [] };
  book.id = raw.match(/\\id\s+(\w+)/)?.[1] ?? '';
  book.name = (raw.match(/\\toc2\s+(.+)/) ?? raw.match(/\\h\s+(.+)/))?.[1]?.trim() ?? book.id;
  const clean = raw
    .replace(/\\f\s[\s\S]*?\\f\*/g, '')
    .replace(/\\x\s[\s\S]*?\\x\*/g, '')
    .replace(/\\w\s+([^|\\]*?)(\|[^\\]*)?\\w\*/g, '$1')
    .replace(/\\\+?(add|nd|wj|qs|bd|it|sc|tl|k)\*?/g, '');
  let chapter = null;
  let verse = null;
  for (const line of clean.split(/\r?\n/)) {
    const c = line.match(/^\\c\s+(\d+)/);
    if (c) { chapter = { n: +c[1], verses: [] }; book.chapters.push(chapter); verse = null; continue; }
    if (!chapter) continue;
    const parts = line.split(/(?=\\v\s+\d+)/);
    for (const part of parts) {
      const v = part.match(/^\\v\s+(\d+)\s*([\s\S]*)/);
      if (v) { verse = { n: +v[1], text: '' }; chapter.verses.push(verse); appendText(verse, v[2]); }
      else if (verse && /^\\(q\d?|m|p|pi\d?|li\d?|nb|pc|b)\b/.test(part)) appendText(verse, part.replace(/^\\\w+\s?/, ''));
      else if (verse && !part.startsWith('\\')) appendText(verse, part);
    }
  }
  for (const ch of book.chapters) for (const v of ch.verses) v.text = v.text.replace(/\s+/g, ' ').replace(/\s([,.;:!?])/g, '$1').trim();
  return book;
}
function appendText(verse, s) {
  const t = s.replace(/\\[a-z0-9]+\*?/gi, '').trim();
  if (t) verse.text += ' ' + t;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const only = args.includes('--book') ? args[args.indexOf('--book') + 1] : null;
  mkdirSync(OUT, { recursive: true });
  const rows = [];
  for (const f of readdirSync(SRC).filter((x) => x.endsWith('.usfm')).sort()) {
    const book = parseUsfm(readFileSync(join(SRC, f), 'utf8'));
    if (only && book.id !== only) continue;
    writeFileSync(join(OUT, `${book.id}.json`), JSON.stringify(book));
    const chars = book.chapters.reduce((s, c) => s + c.verses.reduce((a, v) => a + v.text.length + 1, 0), 0);
    const verses = book.chapters.reduce((s, c) => s + c.verses.length, 0);
    rows.push({ id: book.id, name: book.name, ch: book.chapters.length, verses, chars });
  }
  if (args.includes('--stats')) {
    rows.sort((a, b) => a.chars - b.chars).forEach((r) => console.log(`${r.id}\t${r.name.padEnd(22)}\t${r.ch} Kap.\t${r.verses} V.\t${r.chars} Zeichen`));
    console.log('Gesamt:', rows.reduce((s, r) => s + r.chars, 0));
  }
}
