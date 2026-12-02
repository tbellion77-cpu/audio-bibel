import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { MOTION } from '../design';

/** Drei Balken, die tanzen, solange gesprochen wird – und ruhig liegen, sobald Pause ist. */
export function Equalizer({ active, color, size = 16 }: { active: boolean; color: string; size?: number }) {
  return (
    <View style={{ width: size, height: size, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {[0, 1, 2].map((i) => <Bar key={i} i={i} active={active} color={color} size={size} />)}
    </View>
  );
}

function Bar({ i, active, color, size }: { i: number; active: boolean; color: string; size: number }) {
  const reduce = useReducedMotion();
  const h = useSharedValue(0.3);
  useEffect(() => {
    if (!active || reduce) { h.value = withTiming(0.3, { duration: MOTION.base, easing: MOTION.easeOut }); return; }
    const d = [380, 300, 440][i];
    h.value = withDelay(i * 90, withRepeat(withSequence(
      withTiming(1, { duration: d, easing: Easing.inOut(Easing.quad) }),
      withTiming(0.25 + i * 0.1, { duration: d, easing: Easing.inOut(Easing.quad) }),
    ), -1, true));
  }, [active, reduce, h, i]);
  const s = useAnimatedStyle(() => ({ height: Math.max(2, h.value * size) }));
  return <Animated.View style={[{ width: Math.max(2, size / 5), borderRadius: 2, backgroundColor: color }, s]} />;
}
