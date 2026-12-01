import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useMemo } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, ReduceMotion, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withTiming } from 'react-native-reanimated';
import { useTheme } from '../state';
import type { ImageKey } from '../generated/images';

export const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
export const EASE_IN_OUT = Easing.bezier(0.77, 0, 0.175, 1);

type Props = {
  image: ImageKey;
  /** Stärke der Abdunklung unten (0–1), damit Text lesbar bleibt. */
  shade?: number;
  particles?: number;
  active?: boolean;
  position?: 'top' | 'center';
};

/** Lebendiger Hintergrund: Duoton-Bild mit langsamer Drift, Lichtpartikeln und Lichtschweif. */
export function Backdrop({ image, shade = 0.85, particles = 14, active = true, position = 'center' }: Props) {
  const t = useTheme();
  const reduce = useReducedMotion();
  const drift = useSharedValue(0);
  const sweep = useSharedValue(0);

  useEffect(() => {
    if (reduce || !active) { drift.value = withTiming(0, { duration: 400 }); return; }
    drift.value = withRepeat(withTiming(1, { duration: 22000, easing: Easing.inOut(Easing.sin), reduceMotion: ReduceMotion.Never }), -1, true);
    sweep.value = withRepeat(withTiming(1, { duration: 9000, easing: Easing.inOut(Easing.quad) }), -1, false);
  }, [reduce, active, drift, sweep]);

  const imgS = useAnimatedStyle(() => ({
    transform: [{ scale: 1.08 + drift.value * 0.08 }, { translateY: -drift.value * 14 }, { translateX: drift.value * 6 }],
  }));
  const sweepS = useAnimatedStyle(() => ({ opacity: 0.18 * Math.sin(sweep.value * Math.PI), transform: [{ translateX: -260 + sweep.value * 620 }, { rotate: '18deg' }] }));

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Animated.View style={[StyleSheet.absoluteFill, imgS]}>
        <Image source={t.img[image]} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition={position} transition={500} />
      </Animated.View>
      {!reduce && active && <Animated.View style={[styles.sweep, sweepS]}><LinearGradient colors={['transparent', t.glow, 'transparent']} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={StyleSheet.absoluteFill} /></Animated.View>}
      {!reduce && active && particles > 0 && <Particles count={particles} color={t.glow} />}
      <LinearGradient colors={[`${t.bg}80`, `${t.bg}10`, `${t.bg}${Math.round(shade * 255).toString(16).padStart(2, '0')}`]} locations={[0, 0.38, 0.92]} style={StyleSheet.absoluteFill} />
    </View>
  );
}

function Particles({ count, color }: { count: number; color: string }) {
  const { width, height } = useWindowDimensions();
  const seeds = useMemo(() => Array.from({ length: count }, (_, i) => {
    const r = (n: number) => { const x = Math.sin((i + 1) * 9301 + n * 49297) * 233280; return x - Math.floor(x); };
    return { x: r(1) * width, y: height * (0.35 + r(2) * 0.6), size: 1.5 + r(3) * 3, dur: 7000 + r(4) * 9000, delay: r(5) * 6000, rise: 120 + r(6) * 260 };
  }), [count, width, height]);
  return <>{seeds.map((s, i) => <Mote key={i} {...s} color={color} />)}</>;
}

function Mote({ x, y, size, dur, delay, rise, color }: { x: number; y: number; size: number; dur: number; delay: number; rise: number; color: string }) {
  const p = useSharedValue(0);
  useEffect(() => { p.value = withDelay(delay, withRepeat(withTiming(1, { duration: dur, easing: Easing.linear }), -1, false)); }, [p, dur, delay]);
  const s = useAnimatedStyle(() => ({ opacity: Math.sin(p.value * Math.PI) * 0.85, transform: [{ translateY: -p.value * rise }, { translateX: Math.sin(p.value * Math.PI * 2) * 8 }] }));
  return <Animated.View style={[{ position: 'absolute', left: x, top: y, width: size, height: size, borderRadius: size, backgroundColor: color, shadowColor: color, shadowOpacity: 1, shadowRadius: 6 }, s]} />;
}

const styles = StyleSheet.create({
  sweep: { position: 'absolute', top: -200, bottom: -200, width: 140 },
});
