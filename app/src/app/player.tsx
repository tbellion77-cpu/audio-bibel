import { router } from 'expo-router';
import { useEffect } from 'react';
import { Share, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { Easing, FadeIn, FadeInDown, FadeOut, runOnJS, useAnimatedStyle, useSharedValue, withRepeat, withSpring, withTiming } from 'react-native-reanimated';
import { haptic, MOTION, TOUCH } from '../design';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Backdrop, EASE_OUT } from '../components/Backdrop';
import { Glass, Icon, Press, RoundButton, T } from '../components/ui';
import { AUDIO_BOOK, audioChapters, bookById, fmt, VOICE_NAME } from '../data';
import { useAudio, useSettings } from '../state';

const RATES = [0.8, 0.9, 1, 1.1, 1.25];

/** Lumen Glass: Motiv füllt den Screen, darunter ein Glas-Panel mit allen Bedienelementen. */
export default function Player() {
  const { t, rate, set } = useSettings();
  const a = useAudio();
  const insets = useSafeAreaInsets();
  const book = bookById(AUDIO_BOOK);
  const chapter = a.chapter ?? audioChapters()[0] ?? 1;
  const verses = book?.c[chapter - 1] ?? [];
  const pct = a.duration ? a.time / a.duration : 0;

  useEffect(() => { if (!a.chapter) a.playChapter(chapter, 1); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const pulse = useSharedValue(0);
  useEffect(() => { pulse.value = a.playing ? withRepeat(withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.sin) }), -1, true) : withTiming(0); }, [a.playing, pulse]);
  const glowS = useAnimatedStyle(() => ({ opacity: 0.35 + pulse.value * 0.4, transform: [{ scale: 0.9 + pulse.value * 0.12 }] }));

  const verseText = verses[a.verse - 1] ?? '';

  // Nach unten wischen schließt den Player: ab 140 px oder bei schnellem Wisch (Schwung).
  const dy = useSharedValue(0);
  const close = () => { haptic.soft(); router.back(); };
  const pan = Gesture.Pan().activeOffsetY(12).failOffsetX([-24, 24])
    .onUpdate((e) => { dy.value = e.translationY > 0 ? e.translationY : e.translationY * 0.15; })
    .onEnd((e) => {
      if (e.translationY > 140 || e.velocityY > 900) { dy.value = withTiming(900, { duration: MOTION.base }); runOnJS(close)(); }
      else dy.value = withSpring(0, MOTION.spring);
    });
  const sheetS = useAnimatedStyle(() => ({ transform: [{ translateY: dy.value }], opacity: 1 - Math.min(dy.value / 900, 0.4) }));

  return (
    <GestureDetector gesture={pan}>
    <Animated.View style={[{ flex: 1, backgroundColor: t.bg }, sheetS]}>
      <Backdrop image="sinai" position="top" shade={0.55} particles={10} active={a.playing} />

      <View style={[styles.bar, { top: insets.top + 6 }]}>
        <RoundButton icon="down" label="Schließen" onPress={() => router.back()} />
        <View style={{ width: 40, height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.55)' }} />
        <RoundButton icon="list" label="Mitlesen" onPress={() => router.push('/lesen')} />
      </View>

      <Animated.View entering={FadeInDown.duration(480).easing(EASE_OUT)} style={{ position: 'absolute', left: 10, right: 10, bottom: Math.max(insets.bottom, 10) + 4 }}>
        <Glass radius={40} intensity={60} style={{ paddingHorizontal: 20, paddingTop: 22, paddingBottom: 14, gap: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <T kind="display" style={{ fontSize: 38, lineHeight: 40 }}>{book?.name} {chapter}</T>
              <T kind="medium" style={{ fontSize: 13, color: t.mute, marginTop: 2 }}>{VOICE_NAME} · Vers {a.verse} von {a.verseCount || verses.length}</T>
            </View>
            <Press label="Vers teilen" onPress={() => Share.share({ message: `„${verseText}“ – ${book?.name} ${chapter},${a.verse} (Luther 1912)` }).catch(() => {})}>
              <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' }}><Icon name="share" size={19} /></View>
            </Press>
          </View>

          <Animated.View key={a.verse} entering={FadeIn.duration(MOTION.slow).easing(MOTION.easeOut)} exiting={FadeOut.duration(MOTION.fast)} style={{ minHeight: 48 }}>
            <T kind="serif" numberOfLines={2} style={{ fontSize: 19, lineHeight: 24, color: `${t.ink}d9` }}>„{verseText}“</T>
          </Animated.View>

          <View style={{ gap: 8 }}>
            <View style={{ height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.16)', overflow: 'hidden' }}>
              <View style={{ width: `${pct * 100}%`, height: 8, borderRadius: 4, backgroundColor: t.ink }} />
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <T kind="medium" style={{ fontSize: 12, color: t.mute, fontVariant: ['tabular-nums'] }}>{fmt(a.time)}</T>
              <T kind="medium" style={{ fontSize: 12, color: t.mute, fontVariant: ['tabular-nums'] }}>−{fmt(Math.max(0, a.duration - a.time))}</T>
            </View>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-evenly' }}>
            <Press label="Vers zurück" scaleTo={0.86} haptic="tap" onPress={() => a.stepVerse(-1)}>
              <View style={styles.skip}><Icon name="prev" size={30} /></View>
            </Press>
            <Press label={a.playing ? 'Pause' : 'Abspielen'} haptic="action" scaleTo={0.9} onPress={a.toggle}>
              <View style={{ width: 80, height: 80, alignItems: 'center', justifyContent: 'center' }}>
                <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: 40, backgroundColor: 'rgba(255,255,255,0.12)' }, glowS]} />
                <Icon name={a.playing ? 'pause' : 'play'} size={40} color={t.ink} />
              </View>
            </Press>
            <Press label="Vers vor" scaleTo={0.86} onPress={() => a.stepVerse(1)}>
              <View style={styles.skip}><Icon name="next" size={30} /></View>
            </Press>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Press label="Mitlesen" onPress={() => router.push('/lesen')}>
              <View style={styles.tool}><Icon name="book" size={21} color={t.mute} /></View>
            </Press>
            <Press label="Tempo ändern" onPress={() => set({ rate: RATES[(RATES.indexOf(rate) + 1) % RATES.length] })}>
              <View style={{ height: TOUCH, paddingHorizontal: 18, borderRadius: TOUCH / 2, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' }}>
                <T kind="bold" style={{ fontSize: 12 }}>{rate.toLocaleString('de-DE')}× Tempo</T>
              </View>
            </Press>
            <Press label="Bibliothek" onPress={() => router.navigate('/bibliothek')}>
              <View style={styles.tool}><Icon name="library" size={21} color={t.mute} /></View>
            </Press>
          </View>
        </Glass>
      </Animated.View>
    </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  bar: { position: 'absolute', left: 16, right: 16, zIndex: 5, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  skip: { width: 56, height: 56, alignItems: 'center', justifyContent: 'center' },
  tool: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
