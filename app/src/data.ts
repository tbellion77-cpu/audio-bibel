import { AUDIO, AUDIO_BOOK, AUDIO_VOICE, TIMINGS } from './generated/audio';

export type Book = { id: string; name: string; t: 'AT' | 'NT'; c: string[][] };

export const BIBLE: Book[] = require('../assets/bible/deu1912.json');
export const TRANSLATION = 'Luther 1912';
export const VOICE_NAME = AUDIO_VOICE;
export { AUDIO_BOOK };

export const bookById = (id: string) => BIBLE.find((b) => b.id === id);

export const hasAudio = (bookId: string, chapter?: number) =>
  bookId === AUDIO_BOOK && (chapter === undefined ? Object.keys(AUDIO).length > 0 : chapter in AUDIO);

export const audioSource = (chapter: number) => AUDIO[chapter];
export const timings = (chapter: number) => TIMINGS[chapter];
export const audioChapters = () => Object.keys(AUDIO).map(Number).sort((a, b) => a - b);

export const BOOK_TITLES: Record<string, string> = { PRO: 'Die Sprüche Salomos' };

export type FeedItem = { chapter: number; verse: number; text: string };

/** Alle vertonten Verse des Hörbuchs, für den Swipe-Feed. */
export function feedItems(shuffle: boolean): FeedItem[] {
  const book = bookById(AUDIO_BOOK);
  if (!book) return [];
  const items = audioChapters().flatMap((c) => book.c[c - 1].map((text, i) => ({ chapter: c, verse: i + 1, text })))
    .filter((it) => it.text.split(' ').length >= 6);
  if (!shuffle) return items;
  let seed = 23;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  return [...items].sort(() => rnd() - 0.5);
}

export const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
