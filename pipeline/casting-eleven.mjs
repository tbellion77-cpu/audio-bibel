// Casting: ein Text, mehrere ElevenLabs-Stimmen → docs/mockup/eleven/<id>.mp3 + index.json
// Aufruf: node pipeline/casting-eleven.mjs [--model eleven_v4] [--test]
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'docs/mockup/eleven');
const env = Object.fromEntries(readFileSync(join(ROOT, '.env.local'), 'utf8').split('\n')
  .filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]));
const H = { 'xi-api-key': env.ELEVENLABS_API_KEY, 'Content-Type': 'application/json' };
const args = process.argv.slice(2);
const MODEL = args.includes('--model') ? args[args.indexOf('--model') + 1] : 'eleven_v4';

const VOICES = [
  ['Fghah4fztZORbiKfIGAs', 'Thomas', 'männlich · ruhig, Autorität'],
  ['bAFkvitDGeDMmqo9gJzO', 'Niander', 'männlich · tief, reif'],
  ['kkJxCnlRCckmfFvzDW5Q', 'Alexander', 'männlich · Hörbuch-Erzähler'],
  ['elrPOnQZaau5IoISMrJe', 'Clemens', 'männlich · ernst, erzählend'],
  ['ViKqgJNeCiWZlYgHiAOO', 'Annika', 'weiblich · ruhig, warm'],
  ['uvysWDLbKpA4XvpD3GI6', 'Leonie', 'weiblich · klar, fesselnd'],
];
const psa = JSON.parse(readFileSync(join(ROOT, 'pipeline/data/deu1912/PSA.json'), 'utf8'));
const verses = psa.chapters[22].verses.slice(0, 3).map((v) => v.text);
const tts = (t) => t.replace(/\bHERRN\b/g, 'Herrn').replace(/\bHERR\b/g, 'Herr');
const text = tts(verses.join(' '));

async function synth(id) {
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${id}/with-timestamps?output_format=mp3_44100_128`, {
    method: 'POST', headers: H,
    body: JSON.stringify({ text, model_id: MODEL, language_code: 'de' }),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(`${res.status} ${JSON.stringify(json.detail ?? json).slice(0, 220)}`);
  return json;
}

mkdirSync(OUT, { recursive: true });
const list = args.includes('--test') ? VOICES.slice(0, 1) : VOICES;
const index = [];
for (const [id, name, desc] of list) {
  const file = join(OUT, `${MODEL}-${name}.mp3`);
  let alignment = null;
  if (!existsSync(file)) {
    const r = await synth(id);
    writeFileSync(file, Buffer.from(r.audio_base64, 'base64'));
    alignment = r.normalized_alignment ?? r.alignment;
    writeFileSync(file.replace('.mp3', '.json'), JSON.stringify(alignment));
  }
  index.push({ name, desc, model: MODEL, audio: `eleven/${MODEL}-${name}.mp3`, align: `eleven/${MODEL}-${name}.json` });
  console.log(`✓ ${name}`);
}
const idxFile = join(OUT, 'index.json');
const prev = existsSync(idxFile) ? JSON.parse(readFileSync(idxFile, 'utf8')) : { voices: [] };
const merged = [...prev.voices.filter((v) => !index.some((n) => n.audio === v.audio)), ...index];
writeFileSync(idxFile, JSON.stringify({ text: verses, voices: merged }, null, 1));
console.log(`Zeichen pro Stimme: ${text.length}`);
