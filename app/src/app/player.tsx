import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Backdrop } from '../components/Backdrop';
import { Wave } from '../components/Wave';
import { Glass, Icon, Press, RoundButton, T } from '../components/ui';
import { AUDIO_BOOK, audioChapters, bookById, fmt, VOICE_NAME } from '../data';
import { useAudio, useTheme } from '../state';
import { SPRING } from '../theme';

const STEP = 13; // Grad pro Vers auf dem Bogen

export default function Player() {
  const t = useTheme();
  const a = useAudio();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const book = bookById(AUDIO_BOOK);
  const chapter = a.chapter ?? audioChapters()[0] ?? 1;
  const R = width * 0.92;

  useEffect(() => { if (!a.chapter) a.playChapter(chapter, 1); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const rot = useSharedValue(0);
  useEffect(() => { rot.value = withSpring(-(a.verse - 1) * STEP, SPRING); }, [a.verse, rot]);
  const arcS = useAnimatedStyle(() => ({ transform: [{ rotate: `${rot.value}deg` }] }));

  const pulse = useSharedValue(0);
  useEffect(() => { pulse.value = a.playing ? withRepeat(withTiming(1, { duration: 1300, easing: Easing.inOut(Easing.sin) }), -1, true) : withTiming(0); }, [a.playing, pulse]);
  const ringS = useAnimatedStyle(() => ({ shadowOpacity: 0.45 + pulse.value * 0.45, shadowRadius: 12 + pulse.value * 14, transform: [{ scale: 1 + pulse.value * 0.025 }] }));

  const verses = book?.c[chapter - 1] ?? [];
  const domeTop = 300;

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <View style={[StyleSheet.absoluteFill, { bottom: domeTop - 40 }]}>
        <Backdrop image="player" position="top" shade={1} particles={12} active={a.playing} />
      </View>

      <View style={[styles.bar, { top: insets.top + 6 }]}>
        <RoundButton icon="back" label="Schließen" onPress={() => router.back()} />
        <T kind="medium" style={{ fontSize: 15 }}>Jetzt hören</T>
        <RoundButton icon="list" label="Mitlesen" onPress={() => router.push('/lesen')} />
      </View>

      {/* Vers-Bogen */}
      <View pointerEvents="none" style={{ position: 'absolute', left: (width - R * 2) / 2, top: 0, bottom: 0, width: R * 2, justifyContent: 'flex-end' }}>
        <Animated.View style={[{ width: R * 2, height: R * 2, marginBottom: domeTop + 20 - R * 2 }, arcS]}>
          {verses.map((_, i) => {
            const ang = i * STEP;
            const on = i === a.verse - 1;
            if (Math.abs(i - (a.verse - 1)) > 6) return null;
            return (
              <View key={i} style={{ position: 'absolute', left: R - 40, top: 0, width: 80, height: R * 2, alignItems: 'center', transform: [{ rotate: `${ang}deg` }] }}>
                <T kind="caps" style={{ fontSize: on ? 11.5 : 10, color: on ? t.ink : t.mute, letterSpacing: 2 }}>Vers {i + 1}</T>
              </View>
            );
          })}
        </Animated.View>
      </View>

      {/* Kuppel */}
      <View style={{ position: 'absolute', left: -60, right: -60, bottom: 0, height: domeTop, borderTopLeftRadius: 400, borderTopRightRadius: 400, overflow: 'hidden', borderWidth: 1, borderColor: t.line }}>
        <LinearGradient colors={[t.bg2, t.bg]} locations={[0, 0.7]} style={StyleSheet.absoluteFill} />
      </View>
      <View style={{ position: 'absolute', left: width / 2 - 24, bottom: domeTop - 24, width: 0, height: 0, borderLeftWidth: 24, borderRightWidth: 24, borderTopWidth: 26, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderTopColor: t.acc }} />

      <View style={{ position: 'absolute', left: 0, right: 0, bottom: insets.bottom + 18, height: domeTop - 46, alignItems: 'center' }}>
        <T kind="display" style={{ fontSize: 22, letterSpacing: 1.5 }}>{(book?.name ?? '').toUpperCase()} {chapter}</T>
        <T kind="caps" style={{ color: t.mute, marginTop: 6 }}>Vers {a.verse} von {a.verseCount || verses.length} · {VOICE_NAME}</T>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 22, marginTop: 22 }}>
          <SkipButton icon="prev" onPress={() => a.stepVerse(-1)} label="Vers zurück" />
          <Press onPress={a.toggle} label={a.playing ? 'Pause' : 'Abspielen'} scaleTo={0.92}>
            <View style={{ width: 84, height: 84, borderRadius: 42, alignItems: 'center', justifyContent: 'center', backgroundColor: `${t.ink}10`, borderWidth: 1, borderColor: t.line }}>
              <Animated.View style={[{ position: 'absolute', top: 9, left: 9, right: 9, bottom: 9, borderRadius: 40, borderWidth: 2, borderColor: t.acc, shadowColor: t.glow, shadowOffset: { width: 0, height: 0 } }, ringS]} />
              <Icon name={a.playing ? 'pause' : 'play'} size={26} />
            </View>
          </Press>
          <SkipButton icon="next" onPress={() => a.stepVerse(1)} label="Vers vor" />
        </View>

        <View style={{ alignSelf: 'stretch', paddingHorizontal: 26, marginTop: 'auto' }}>
          <Wave active={a.playing} pulse={a.word} height={30} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <T style={{ fontSize: 11, color: t.mute, width: 34 }}>{fmt(a.time)}</T>
            <View style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: t.line }}>
              <View style={{ width: `${a.duration ? (a.time / a.duration) * 100 : 0}%`, height: 3, borderRadius: 2, backgroundColor: t.acc }} />
            </View>
            <T style={{ fontSize: 11, color: t.mute, width: 34, textAlign: 'right' }}>{fmt(a.duration)}</T>
          </View>
        </View>
      </View>
    </View>
  );
}

function SkipButton({ icon, onPress, label }: { icon: 'prev' | 'next'; onPress: () => void; label: string }) {
  const t = useTheme();
  return (
    <View style={{ alignItems: 'center', gap: 6 }}>
      <Press onPress={onPress} label={label} scaleTo={0.88}>
        <Glass radius={27} style={{ width: 54, height: 54, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} size={18} /></Glass>
      </Press>
      <T kind="caps" style={{ fontSize: 8.5, color: t.mute }}>Vers</T>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { position: 'absolute', left: 18, right: 18, zIndex: 5, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
