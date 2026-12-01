// Vertont ein Buch kapitelweise mit ElevenLabs und erzeugt Audio + Vers-/Wort-Timings.
// Aufruf: node pipeline/generate-book.mjs --book PRO [--from 1] [--to 31] [--voice Fghah4fztZORbiKfIGAs] [--model eleven_v4]
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const env = Object.fromEntries(readFileSync(join(ROOT, '.env.local'), 'utf8').split('\n')
  .filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]));
const KEY = env.ELEVENLABS_API_KEY;
const args = process.argv.slice(2);
const arg = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d);
const BOOK = arg('--book', 'PRO');
const VOICE = arg('--voice', 'Fghah4fztZORbiKfIGAs');
const MODEL = arg('--model', 'eleven_v4');
const book = JSON.parse(readFileSync(join(ROOT, `pipeline/data/deu1912/${BOOK}.json`), 'utf8'));
const FROM = +arg('--from', 1);
const TO = +arg('--to', book.chapters.length);
const OUT = join(ROOT, `pipeline/out/audio/${BOOK}`);
mkdirSync(OUT, { recursive: true });

const tts = (t) => t.replace(/\bHERRN\b/g, 'Herrn').replace(/\bHERR\b/g, 'Herr');
const H = { 'xi-api-key': KEY, 'Content-Type': 'application/json' };
const credits = async () => { const s = await (await fetch('https://api.elevenlabs.io/v1/user/subscription', { headers: H })).json(); return s.character_count; };

async function synth(text, attempt = 1) {
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE}/with-timestamps?output_format=mp3_44100_128`, {
    method: 'POST', headers: H,
    body: JSON.stringify({ text, model_id: MODEL, language_code: 'de' }),
  });
  const json = await res.json();
  if (!res.ok) {
    if (attempt < 3 && res.status >= 429) { await new Promise((r) => setTimeout(r, 4000 * attempt)); return synth(text, attempt + 1); }
    throw new Error(`${res.status} ${JSON.stringify(json.detail ?? json).slice(0, 300)}`);
  }
  return json;
}

// Ordnet Zeichen-Zeitmarken den Versen und Wörtern zu (Texte haben dieselbe Wortanzahl wie die Anzeige).
function buildTimings(intro, verses, al) {
  const chars = al.characters, st = al.character_start_times_seconds, en = al.character_end_times_seconds;
  const words = [];
  let s = null, e = 0;
  chars.forEach((c, j) => {
    if (/\s/.test(c)) { if (s !== null) { words.push([s, e]); s = null; } }
    else { if (s === null) s = st[j]; e = en[j]; }
  });
  if (s !== null) words.push([s, e]);
  const introWords = intro.split(/\s+/).filter(Boolean).length;
  let w = introWords;
  return verses.map((v, i) => {
    const n = v.text.split(/\s+/).filter(Boolean).length;
    const ws = words.slice(w, w + n).map(([a, b]) => [+a.toFixed(3), +b.toFixed(3)]);
    w += n;
    return { v: v.n, start: ws[0]?.[0] ?? 0, end: ws.at(-1)?.[1] ?? 0, words: ws, ok: ws.length === n };
  });
}

const before = await credits();
for (let c = FROM; c <= TO; c++) {
  const ch = book.chapters[c - 1];
  const mp3 = join(OUT, `${String(c).padStart(2, '0')}.mp3`);
  const tj = join(OUT, `${String(c).padStart(2, '0')}.json`);
  if (existsSync(mp3) && existsSync(tj)) { console.log(`· Kapitel ${c} vorhanden`); continue; }
  const intro = c === 1 ? `${book.name}. Kapitel ${c}.` : `Kapitel ${c}.`;
  const text = [intro, ...ch.verses.map((v) => tts(v.text))].join('\n');
  const r = await synth(text);
  const al = r.normalized_alignment ?? r.alignment;
  const timings = buildTimings(intro, ch.verses, al);
  writeFileSync(mp3, Buffer.from(r.audio_base64, 'base64'));
  writeFileSync(tj, JSON.stringify({ book: BOOK, chapter: c, voice: VOICE, model: MODEL, verses: timings }));
  const bad = timings.filter((t) => !t.ok).length;
  console.log(`✓ Kapitel ${c}: ${text.length} Zeichen, ${timings.length} Verse${bad ? `, ${bad} Verse mit Wort-Abweichung` : ''}`);
}
const after = await credits();
console.log(`Credits verbraucht: ${after - before} · insgesamt verbraucht: ${after}`);
