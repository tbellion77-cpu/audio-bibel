// Kopiert fertige Kapitel komprimiert in die App und erzeugt die statische Asset-Map.
// Aufruf: node pipeline/export-app.mjs --book PRO
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const BOOK = args.includes('--book') ? args[args.indexOf('--book') + 1] : 'PRO';
const SRC = join(ROOT, `pipeline/out/audio/${BOOK}`);
const DST = join(ROOT, `app/assets/audio/${BOOK}`);
mkdirSync(DST, { recursive: true });
mkdirSync(join(ROOT, 'app/src/generated'), { recursive: true });

const chapters = readdirSync(SRC).filter((f) => /^\d+\.json$/.test(f)).map((f) => +f.slice(0, 2)).sort((a, b) => a - b);
const timings = {};
for (const c of chapters) {
  const nn = String(c).padStart(2, '0');
  const out = join(DST, `${nn}.mp3`);
  if (!existsSync(out)) execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', join(SRC, `${nn}.mp3`), '-ac', '1', '-b:a', '64k', out]);
  const t = JSON.parse(readFileSync(join(SRC, `${nn}.json`), 'utf8'));
  const dur = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', out]).toString());
  timings[c] = { d: +dur.toFixed(2), v: t.verses.map((v) => [+v.start.toFixed(2), +v.end.toFixed(2), v.words.map(([a]) => +a.toFixed(2))]) };
}
writeFileSync(join(DST, 'timings.json'), JSON.stringify(timings));
const lines = chapters.map((c) => `  ${c}: require('../../assets/audio/${BOOK}/${String(c).padStart(2, '0')}.mp3'),`);
writeFileSync(join(ROOT, 'app/src/generated/audio.ts'), `// Automatisch erzeugt von pipeline/export-app.mjs – nicht von Hand ändern.\nexport const AUDIO_BOOK = '${BOOK}';\nexport const AUDIO_VOICE = 'Thomas';\nexport const AUDIO: Record<number, number> = {\n${lines.join('\n')}\n};\nexport const TIMINGS: Record<number, { d: number; v: [number, number, number[]][] }> = require('../../assets/audio/${BOOK}/timings.json');\n`);
console.log(`${chapters.length} Kapitel exportiert`);
