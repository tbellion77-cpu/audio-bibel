import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAudioPlayer, setAudioModeAsync, useAudioPlayerStatus } from 'expo-audio';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AUDIO_BOOK, audioChapters, audioSource, bookById, timings, VOICE_NAME } from './data';
import { THEMES, type Theme, type ThemeId } from './theme';

type Settings = { theme: ThemeId; rate: number; auto: boolean; onboarded: boolean };
const DEFAULTS: Settings = { theme: 'perlmutt', rate: 1, auto: true, onboarded: false };
const KEY = 'audio-bibel/settings-v2';

type SettingsCtx = Settings & { ready: boolean; set: (p: Partial<Settings>) => void; t: Theme };
const SettingsContext = createContext<SettingsCtx | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [s, setS] = useState<Settings>(DEFAULTS);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => raw && setS({ ...DEFAULTS, ...JSON.parse(raw) }))
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);
  const set = useCallback((p: Partial<Settings>) => {
    setS((prev) => {
      const next = { ...prev, ...p };
      AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);
  const value = useMemo(() => ({ ...s, ready, set, t: THEMES[s.theme] }), [s, ready, set]);
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export const useSettings = () => {
  const c = useContext(SettingsContext);
  if (!c) throw new Error('SettingsProvider fehlt');
  return c;
};
export const useTheme = () => useSettings().t;

type Clip = { chapter: number; verse: number; onEnd?: () => void };
type AudioCtx = {
  chapter: number | null;
  clip: Clip | null;
  playing: boolean;
  time: number;
  duration: number;
  verse: number;
  word: number;
  verseCount: number;
  playChapter: (chapter: number, verse?: number) => void;
  playVerse: (chapter: number, verse: number, onEnd?: () => void) => void;
  toggle: () => void;
  pause: () => void;
  stepVerse: (delta: number) => void;
  seekVerse: (verse: number) => void;
  seek: (seconds: number) => void;
};
const AudioContext = createContext<AudioCtx | null>(null);

/** Index des Elements, dessen Start <= t ist (Starts aufsteigend). */
const findIndex = (starts: number[], t: number) => {
  let lo = 0, hi = starts.length - 1, r = -1;
  while (lo <= hi) { const m = (lo + hi) >> 1; if (starts[m] <= t + 0.02) { r = m; lo = m + 1; } else hi = m - 1; }
  return r;
};

export function AudioProvider({ children }: { children: ReactNode }) {
  const { rate, auto } = useSettings();
  const player = useMemo(() => createAudioPlayer(null, { updateInterval: 80 }), []);
  const status = useAudioPlayerStatus(player);
  const [chapter, setChapter] = useState<number | null>(null);
  const [clip, setClip] = useState<Clip | null>(null);
  const pending = useRef<{ at: number; play: boolean } | null>(null);
  const loaded = useRef<number | null>(null);
  const clipRef = useRef<Clip | null>(null);
  if (__DEV__ && typeof window !== 'undefined') (window as unknown as { __player: unknown }).__player = player;

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: 'doNotMix' }).catch(() => {});
    return () => player.remove();
  }, [player]);

  useEffect(() => { player.setPlaybackRate(rate); }, [player, rate]);

  const load = useCallback((c: number) => {
    if (loaded.current === c) return false;
    player.replace(audioSource(c));
    loaded.current = c;
    setChapter(c);
    return true;
  }, [player]);

  const go = useCallback((at: number, play: boolean) => {
    if (player.isLoaded && loaded.current !== null && !pending.current) {
      player.seekTo(Math.max(0, at)).then(() => { if (play) player.play(); });
    } else {
      pending.current = { at, play };
    }
  }, [player]);

  // Nach einem Quellwechsel erst springen, wenn der Player wirklich geladen ist.
  useEffect(() => {
    if (player.isLoaded && pending.current) {
      const { at, play } = pending.current;
      pending.current = null;
      player.seekTo(Math.max(0, at)).then(() => { if (play) player.play(); });
    }
  }, [status, player]);

  const verseStart = (c: number, v: number) => timings(c)?.v[v - 1]?.[0] ?? 0;

  const lockScreen = useCallback((c: number) => {
    try {
      player.setActiveForLockScreen(true, { title: `${bookById(AUDIO_BOOK)?.name ?? ''} ${c}`, artist: `${VOICE_NAME} · Luther 1912`, albumTitle: 'Audio-Bibel' });
    } catch {}
  }, [player]);

  const playChapter = useCallback((c: number, v = 1) => {
    clipRef.current = null; setClip(null);
    const fresh = load(c);
    if (fresh) pending.current = { at: verseStart(c, v), play: true };
    else go(verseStart(c, v), true);
    lockScreen(c);
  }, [load, go, lockScreen]);

  const playVerse = useCallback((c: number, v: number, onEnd?: () => void) => {
    const next = { chapter: c, verse: v, onEnd };
    clipRef.current = next; setClip(next);
    const fresh = load(c);
    const at = Math.max(0, verseStart(c, v) - 0.05);
    if (fresh) pending.current = { at, play: true };
    else go(at, true);
  }, [load, go]);

  const t = status.currentTime ?? 0;
  const tm = chapter ? timings(chapter) : undefined;
  const starts = useMemo(() => tm?.v.map((x) => x[0]) ?? [], [tm]);
  const vIdx = tm ? Math.max(0, findIndex(starts, t)) : 0;
  const wIdx = tm ? findIndex(tm.v[vIdx]?.[2] ?? [], t) : -1;

  // Clip-Ende (Swipe) und Kapitel-Ende
  useEffect(() => {
    const c = clipRef.current;
    if (c && tm && status.playing) {
      const end = tm.v[c.verse - 1]?.[1];
      if (end !== undefined && t >= end + 0.25) {
        player.pause();
        clipRef.current = null;
        setClip(null);
        c.onEnd?.();
      }
    }
  }, [t, tm, status.playing, player]);

  useEffect(() => {
    if (!status.didJustFinish || clipRef.current || !chapter || !auto) return;
    const list = audioChapters();
    const next = list[list.indexOf(chapter) + 1];
    if (next) playChapter(next, 1);
  }, [status.didJustFinish, chapter, auto, playChapter]);

  const value = useMemo<AudioCtx>(() => ({
    chapter, clip, playing: status.playing, time: t, duration: tm?.d ?? status.duration ?? 0,
    verse: vIdx + 1, word: wIdx, verseCount: tm?.v.length ?? 0,
    playChapter, playVerse,
    toggle: () => { if (!chapter) return playChapter(audioChapters()[0] ?? 1, 1); if (status.playing) player.pause(); else { clipRef.current = null; setClip(null); player.play(); } },
    pause: () => player.pause(),
    stepVerse: (d) => {
      if (!chapter || !tm) return;
      const inVerse = t - (tm.v[vIdx]?.[0] ?? 0);
      const target = d < 0 && inVerse > 1.5 ? vIdx : vIdx + d;
      if (target < 0) return go(0, status.playing);
      if (target >= tm.v.length) return;
      go(tm.v[target][0], status.playing);
    },
    seekVerse: (v) => chapter && tm && go(tm.v[v - 1]?.[0] ?? 0, true),
    seek: (s) => go(s, status.playing),
  }), [chapter, clip, status.playing, status.duration, t, tm, vIdx, wIdx, playChapter, playVerse, player, go]);

  return <AudioContext.Provider value={value}>{children}</AudioContext.Provider>;
}

export const useAudio = () => {
  const c = useContext(AudioContext);
  if (!c) throw new Error('AudioProvider fehlt');
  return c;
};
