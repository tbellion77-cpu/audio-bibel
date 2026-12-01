// Vertont ein Kapitel Vers für Vers mit Google Chirp 3 HD und erzeugt Audio + Vers-/Wort-Timings.
// Aufruf: node pipeline/casting-google.mjs [--list] [--voices Charon,Sulafat] [--chapter pipeline/data/ps23.json]
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'docs/mockup/probe');
const TMP = join(ROOT, 'pipeline/cache');
const PAUSE = 0.55;
const RATE = 0.92;
const PREFERRED = ['Charon', 'Iapetus', 'Algieba', 'Sulafat', 'Achernar', 'Schedar', 'Gacrux', 'Enceladus'];

const env = Object.fromEntries(
  readFileSync(join(ROOT, '.env.local'), 'utf8').split('\n')
    .filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]),
);
const KEY = env.GOOGLE_TTS_API_KEY;
if (!KEY) { console.error('GOOGLE_TTS_API_KEY fehlt in .env.local'); process.exit(1); }

const args = process.argv.slice(2);
const arg = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };
const API = 'https://texttospeech.googleapis.com/v1';

async function api(path, body) {
  const res = await fetch(`${API}/${path}${path.includes('?') ? '&' : '?'}key=${KEY}`, body
    ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
    : undefined);
  const json = await res.json();
  if (!res.ok) throw new Error(`${res.status}: ${json.error?.message ?? JSON.stringify(json)}`);
  return json;
}

const { voices } = await api('voices?languageCode=de-DE');
const chirp = voices.filter((v) => v.name.includes('Chirp3-HD'));
if (args.includes('--list')) {
  chirp.forEach((v) => console.log(v.name, v.ssmlGender));
  process.exit(0);
}

const wanted = arg('--voices')?.split(',') ?? PREFERRED.slice(0, 5);
const selected = wanted
  .map((w) => chirp.find((v) => v.name.endsWith(`-${w}`)))
  .filter(Boolean);
if (!selected.length) { console.error('Keine passenden Chirp-3-HD-Stimmen gefunden. Mit --list prüfen.'); process.exit(1); }

const chapter = JSON.parse(readFileSync(arg('--chapter') ?? join(ROOT, 'pipeline/data/ps23.json'), 'utf8'));
const ttsText = (t) => t.replace(/\bHERRN\b/g, 'Herrn').replace(/\bHERR\b/g, 'Herr');
const duration = (f) => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString());

mkdirSync(OUT, { recursive: true });
mkdirSync(TMP, { recursive: true });
const silence = join(TMP, 'pause.mp3');
if (!existsSync(silence)) {
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i', 'anullsrc=r=24000:cl=mono', '-t', String(PAUSE), '-c:a', 'libmp3lame', '-b:a', '64k', silence]);
}

let chars = 0;
const index = [];
for (const voice of selected) {
  const short = voice.name.split('-').pop();
  const parts = [];
  for (const [i, verse] of chapter.verses.entries()) {
    const file = join(TMP, `${short}-v${i + 1}.mp3`);
    if (!existsSync(file)) {
      const text = ttsText(verse);
      chars += text.length;
      const body = { input: { text }, voice: { languageCode: 'de-DE', name: voice.name }, audioConfig: { audioEncoding: 'MP3', speakingRate: RATE } };
      const { audioContent } = await api('text:synthesize', body);
      writeFileSync(file, Buffer.from(audioContent, 'base64'));
    }
    parts.push(file);
  }

  // Timings: Versgrenzen exakt aus den Einzeldauern, Wörter vorerst proportional zur Zeichenlänge.
  let t = 0;
  const timings = chapter.verses.map((verse, i) => {
    const d = duration(parts[i]);
    const words = verse.split(' ');
    const total = words.reduce((s, w) => s + w.length + 1, 0);
    let wt = t;
    const w = words.map((word) => { const start = wt; wt += d * ((word.length + 1) / total); return [Number(start.toFixed(3)), Number(wt.toFixed(3))]; });
    const v = { verse: i + 1, start: Number(t.toFixed(3)), end: Number((t + d).toFixed(3)), words: w };
    t += d + PAUSE;
    return v;
  });

  const list = join(TMP, `${short}-list.txt`);
  writeFileSync(list, parts.flatMap((p, i) => [`file '${p}'`, ...(i < parts.length - 1 ? [`file '${silence}'`] : [])]).join('\n'));
  const outFile = join(OUT, `${short}.mp3`);
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '96k', outFile]);
  writeFileSync(join(OUT, `${short}.json`), JSON.stringify({ voice: voice.name, gender: voice.ssmlGender, timings }, null, 1));
  index.push({ id: short, name: short, gender: voice.ssmlGender, audio: `probe/${short}.mp3`, timings: `probe/${short}.json` });
  console.log(`✓ ${short} (${voice.ssmlGender}) ${t.toFixed(1)} s`);
}

writeFileSync(join(OUT, 'index.json'), JSON.stringify({ chapter: `${chapter.book} ${chapter.chapter}`, translation: chapter.translation, verses: chapter.verses, voices: index }, null, 1));
console.log(`Zeichen verbraucht (dieser Lauf): ${chars}`);
