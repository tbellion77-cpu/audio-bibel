import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef } from 'react';
import { ScrollView, Text, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Backdrop } from '../components/Backdrop';
import { Glass, Icon, Press, RoundButton, T } from '../components/ui';
import { AUDIO_BOOK, bookById, fmt, hasAudio, VOICE_NAME } from '../data';
import { useAudio, useSettings } from '../state';
import { FONT } from '../theme';

const RATES = [0.8, 0.9, 1, 1.1, 1.25];

/** Lumen Glass: Text über den Dünen, der aktuelle Vers liegt auf einer Glasfläche. */
export default function Lesen() {
  const { t, rate, set } = useSettings();
  const a = useAudio();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ book?: string; chapter?: string }>();
  const bookId = params.book ?? AUDIO_BOOK;
  const chapter = Number(params.chapter ?? a.chapter ?? 1);
  const book = bookById(bookId);
  const audio = hasAudio(bookId, chapter);
  const live = audio && a.chapter === chapter && !a.clip;
  const verses = book?.c[chapter - 1] ?? [];
  const pct = live && a.duration ? a.time / a.duration : 0;

  const scroll = useRef<ScrollViewInstance>(null);
  const ys = useRef<number[]>([]);
  useEffect(() => {
    if (live) scroll.current?.scrollTo({ y: Math.max(0, (ys.current[a.verse - 1] ?? 0) - 150), animated: true });
  }, [a.verse, live]);

  const bottomBar = Math.max(insets.bottom, 14) + 60;

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <View style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 420 }}>
        <Backdrop image="dunes" shade={1} particles={0} active={false} />
      </View>

      <ScrollView ref={scroll} showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: insets.top + 72, paddingHorizontal: 24, paddingBottom: bottomBar + 40 }}>
        <T kind="display" style={{ fontSize: 42, lineHeight: 44 }}>{book?.name} {chapter}</T>
        <T kind="medium" style={{ fontSize: 13, color: t.mute, marginTop: 4, marginBottom: 22 }}>Luther 1912 · {audio ? `gelesen von ${VOICE_NAME}` : 'Stimme folgt'}</T>
        {verses.map((v, i) => {
          const cur = live && i === a.verse - 1;
          const words = v.split(' ');
          const num = <Text style={{ fontFamily: FONT.sansBold, fontSize: 11, color: cur ? t.ink : t.mute }}>{i + 1}  </Text>;
          const body = (
            <Text onPress={() => audio && (live ? a.seekVerse(i + 1) : a.playChapter(chapter, i + 1))}
              style={{ fontFamily: FONT.serif, fontSize: cur ? 24 : 21, lineHeight: cur ? 31 : 29, color: live && !cur ? (i < a.verse - 1 ? `${t.ink}66` : `${t.ink}a6`) : t.ink }}>
              {num}
              {cur ? words.map((w, k) => (
                <Text key={k} style={{ color: k <= a.word ? t.ink : `${t.ink}8c`, textShadowColor: k === a.word ? t.glow : 'transparent', textShadowRadius: k === a.word ? 14 : 0 }}>{w}{k < words.length - 1 ? ' ' : ''}</Text>
              )) : v}
            </Text>
          );
          return (
            <View key={i} onLayout={(e) => { ys.current[i] = e.nativeEvent.layout.y; }} style={{ marginBottom: 16 }}>
              {cur ? <Glass radius={24} intensity={30} style={{ marginHorizontal: -14, padding: 14 }}>{body}</Glass> : body}
            </View>
          );
        })}
      </ScrollView>

      <LinearGradient pointerEvents="none" colors={[t.bg, `${t.bg}00`]} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: insets.top + 64 }} />
      <LinearGradient pointerEvents="none" colors={[`${t.bg}00`, t.bg]} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: bottomBar + 40 }} />

      <View pointerEvents="box-none" style={{ position: 'absolute', top: insets.top + 6, left: 16, right: 16, flexDirection: 'row', justifyContent: 'space-between' }}>
        <RoundButton icon="back" label="Zurück" onPress={() => router.back()} />
        <Glass radius={22} intensity={50} style={{ flexDirection: 'row', padding: 2 }}>
          <Press label="Tempo ändern" onPress={() => set({ rate: RATES[(RATES.indexOf(rate) + 1) % RATES.length] })}>
            <View style={{ height: 44, minWidth: 52, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center' }}><T kind="bold" style={{ fontSize: 12 }}>{rate.toLocaleString('de-DE')}×</T></View>
          </Press>
          <Press label="Player öffnen" onPress={() => { if (audio) { if (!live) a.playChapter(chapter, 1); router.push('/player'); } }}>
            <View style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Icon name="headphones" size={19} /></View>
          </Press>
        </Glass>
      </View>

      <View style={{ position: 'absolute', left: 16, right: 16, bottom: Math.max(insets.bottom, 14) }}>
        <Glass radius={30} intensity={55} style={{ height: 60, flexDirection: 'row', alignItems: 'center', paddingLeft: 20, paddingRight: 7, gap: 12 }}>
          <View style={{ flex: 1, gap: 7 }}>
            <T kind="bold" style={{ fontSize: 13 }}>{!audio ? 'Nur Text · Stimme folgt' : live ? `Vers ${a.verse} · ${fmt(a.time)}` : `${verses.length} Verse · bereit`}</T>
            <View style={{ height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.16)' }}>
              <View style={{ width: `${pct * 100}%`, height: 4, borderRadius: 2, backgroundColor: t.ink }} />
            </View>
          </View>
          <Press label={live && a.playing ? 'Pause' : 'Vorlesen'} haptic="action" onPress={() => audio && (live ? a.toggle() : a.playChapter(chapter, 1))}>
            <View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: audio ? t.ink : t.line, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={live && a.playing ? 'pause' : 'play'} size={18} color={t.bg} />
            </View>
          </Press>
        </Glass>
      </View>
    </View>
  );
}
