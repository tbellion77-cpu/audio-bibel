import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef } from 'react';
import { ScrollView, Text, View, type ScrollViewInstance } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Wave } from '../components/Wave';
import { Glass, Icon, Press, RoundButton, T } from '../components/ui';
import { AUDIO_BOOK, bookById, hasAudio, VOICE_NAME } from '../data';
import { useAudio, useSettings } from '../state';
import { FONT } from '../theme';

const RATES = [0.8, 0.9, 1, 1.1, 1.25];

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

  const scroll = useRef<ScrollViewInstance>(null);
  const ys = useRef<number[]>([]);
  useEffect(() => {
    if (live) scroll.current?.scrollTo({ y: Math.max(0, (ys.current[a.verse - 1] ?? 0) - 12), animated: true });
  }, [a.verse, live]);

  const spin = useSharedValue(0);
  useEffect(() => {
    spin.value = 0;
    if (a.playing && live) spin.value = withRepeat(withTiming(360, { duration: 26000, easing: Easing.linear }), -1, false);
  }, [a.playing, live, spin]);
  const s1 = useAnimatedStyle(() => ({ transform: [{ rotate: `${spin.value}deg` }] }));
  const s2 = useAnimatedStyle(() => ({ transform: [{ rotate: `${-spin.value * 1.4}deg` }] }));

  return (
    <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top + 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18 }}>
        <RoundButton icon="back" label="Zurück" onPress={() => router.back()} />
        <T kind="medium" style={{ fontSize: 15 }}>Mitlesen</T>
        <RoundButton icon="headphones" label="Player" onPress={() => { if (audio) { if (!live) a.playChapter(chapter, 1); router.push('/player'); } }} />
      </View>

      <View style={{ height: 150, marginTop: 10, marginHorizontal: 18 }}>
        <Animated.View style={[orb(124, t.glass), { left: 6, top: 6 }, s1]}>
          <Image source={t.img.psalm} style={{ width: '100%', height: '100%' }} contentFit="cover" />
          <View style={hub(t.bg, t.acc)} />
        </Animated.View>
        <Animated.View style={[orb(92, t.glass), { left: 96, top: 58 }, s2]}>
          <Image source={t.img.hero} style={{ width: '100%', height: '100%' }} contentFit="cover" />
          <View style={hub(t.bg, t.acc)} />
        </Animated.View>
        <View style={{ position: 'absolute', right: 0, top: 22, width: '42%', alignItems: 'flex-end' }}>
          <T kind="display" numberOfLines={2} style={{ fontSize: 24, lineHeight: 29, textAlign: 'right' }}>{book?.name}</T>
          <T kind="caps" style={{ color: t.glow, marginTop: 6 }}>Kapitel {chapter}</T>
          <T style={{ color: t.mute, fontSize: 12, marginTop: 6, textAlign: 'right' }}>{audio ? `${VOICE_NAME} · Luther 1912` : 'Nur Text · Stimme folgt'}</T>
        </View>
      </View>

      <Glass radius={26} style={{ flex: 1, marginHorizontal: 16, marginTop: 12, paddingTop: 14 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 18, marginBottom: 6 }}>
          <T kind="medium" style={{ fontSize: 12.5 }}>{book?.name} {chapter}</T>
          <T style={{ fontSize: 12, color: t.mute }}>{live ? `Vers ${a.verse} / ${verses.length}` : `${verses.length} Verse`}</T>
        </View>
        <ScrollView ref={scroll} contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 30 }} showsVerticalScrollIndicator={false}>
          {verses.map((v, i) => {
            const cur = live && i === a.verse - 1;
            const words = v.split(' ');
            return (
              <Text key={i} onLayout={(e) => { ys.current[i] = e.nativeEvent.layout.y; }}
                onPress={() => audio && (live ? a.seekVerse(i + 1) : a.playChapter(chapter, i + 1))}
                style={{ fontFamily: FONT.serif, fontSize: 20, lineHeight: 30, marginBottom: 8, color: live && !cur ? `${t.ink}59` : t.ink }}>
                <Text style={{ fontFamily: FONT.sansMedium, fontSize: 10, color: t.acc }}>{i + 1}  </Text>
                {cur ? words.map((w, k) => (
                  <Text key={k} style={{ color: k === a.word ? t.glow : k < a.word ? t.ink : `${t.ink}99`, textShadowColor: k === a.word ? t.glow : 'transparent', textShadowRadius: k === a.word ? 12 : 0 }}>{w}{k < words.length - 1 ? ' ' : ''}</Text>
                )) : v}
              </Text>
            );
          })}
        </ScrollView>
        <View style={{ paddingHorizontal: 18, paddingBottom: 10 }}>
          <Wave active={live && a.playing} pulse={a.word} height={40} />
        </View>
      </Glass>

      <View style={{ flexDirection: 'row', gap: 10, marginHorizontal: 16, marginTop: 10 }}>
        <Press style={{ flex: 1 }} label="Tempo ändern" onPress={() => set({ rate: RATES[(RATES.indexOf(rate) + 1) % RATES.length] })}>
          <Glass radius={20} style={{ height: 64, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, gap: 12 }}>
            <View style={{ width: 40, height: 40, borderRadius: 20, borderWidth: 2, borderColor: t.acc, alignItems: 'center', justifyContent: 'center' }}>
              <T kind="medium" style={{ fontSize: 11.5 }}>{rate.toLocaleString('de-DE')}×</T>
            </View>
            <View style={{ flex: 1 }}><T style={{ fontSize: 11, color: t.mute }}>Tempo</T><T kind="medium" numberOfLines={1} style={{ fontSize: 13.5 }}>{rate === 1 ? 'Normal' : rate < 1 ? 'Ruhiger' : 'Zügiger'}</T></View>
          </Glass>
        </Press>
        <Press style={{ flex: 1 }} label="Abspielen" onPress={() => audio && (live ? a.toggle() : a.playChapter(chapter, 1))}>
          <View style={{ height: 64, borderRadius: 20, backgroundColor: audio ? t.acc : t.line, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
            <Icon name={live && a.playing ? 'pause' : 'play'} size={18} color={t.onAcc} />
            <T kind="medium" style={{ color: t.onAcc, fontSize: 14 }}>{!audio ? 'Stimme folgt' : live && a.playing ? 'Pause' : 'Vorlesen'}</T>
          </View>
        </Press>
      </View>
      <View style={{ height: insets.bottom + 12 }} />
    </View>
  );
}

const orb = (size: number, ring: string) => ({ position: 'absolute' as const, width: size, height: size, borderRadius: size / 2, overflow: 'hidden' as const, borderWidth: 6, borderColor: ring });
const hub = (bg: string, acc: string) => ({ position: 'absolute' as const, left: '50%' as const, top: '50%' as const, width: 18, height: 18, marginLeft: -9, marginTop: -9, borderRadius: 9, backgroundColor: bg, borderWidth: 3, borderColor: acc });
