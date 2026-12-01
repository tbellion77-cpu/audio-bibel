import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedProps, useFrameCallback, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { useTheme } from '../state';

const APath = Animated.createAnimatedComponent(Path);

/** Glow-Welle: ruht flach, schwingt beim Sprechen und zuckt bei jedem neuen Wort leicht auf. */
export function Wave({ active, pulse, height = 48 }: { active: boolean; pulse: number; height?: number }) {
  const t = useTheme();
  const [w, setW] = useState(300);
  const time = useSharedValue(0);
  const level = useSharedValue(0);
  const kick = useSharedValue(0);

  useFrameCallback((f) => {
    time.value = f.timestamp;
    kick.value *= 0.92;
  });
  useEffect(() => { level.value = withTiming(active ? 1 : 0, { duration: 600 }); }, [active, level]);
  useEffect(() => { if (active) kick.value = 1; }, [pulse, active, kick]);

  const line = (k: number) =>
    useAnimatedProps(() => {
      const ts = time.value;
      const amp = 1.5 + (height * 0.22 + kick.value * height * 0.18) * level.value;
      let d = '';
      for (let x = 0; x <= w; x += 4) {
        const env = Math.pow(Math.sin((x / w) * Math.PI), 1.5);
        const wob = 0.6 + 0.4 * Math.sin(ts / 140 + x / 24 + k);
        const y = height / 2 + Math.sin(x / (12 + k * 6) + ts / (230 - k * 40) + k * 1.7) * amp * env * wob;
        d += `${x === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
      }
      return { d };
    });
  const p0 = line(0), p1 = line(1), p2 = line(2);

  return (
    <View style={{ height }} onLayout={(e) => setW(Math.max(40, e.nativeEvent.layout.width))}>
      <Svg width={w} height={height}>
        <Defs>
          <LinearGradient id="g" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor={t.glow} stopOpacity="0" />
            <Stop offset="0.5" stopColor={t.glow} stopOpacity="1" />
            <Stop offset="1" stopColor={t.glow} stopOpacity="0" />
          </LinearGradient>
        </Defs>
        <APath animatedProps={p2} stroke={t.acc} strokeOpacity={0.35} strokeWidth={1} fill="none" />
        <APath animatedProps={p1} stroke={t.acc} strokeOpacity={0.5} strokeWidth={1.2} fill="none" />
        <APath animatedProps={p0} stroke="url(#g)" strokeWidth={2.2} fill="none" />
      </Svg>
    </View>
  );
}
