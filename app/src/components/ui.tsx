import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { haptic, MOTION, RADIUS, TOUCH, TYPE } from '../design';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { useTheme } from '../state';
import { FONT, GLASS } from '../theme';

/** Lumen Glass: Milchglas mit Verlauf und Lichtkante oben (wie iOS-Glas). */
export function Glass({ children, style, radius = 24, intensity = 40 }: { children?: ReactNode; style?: StyleProp<ViewStyle>; radius?: number; intensity?: number }) {
  const t = useTheme();
  const edgeInset = Math.min(radius, 28) * 0.7;
  return (
    <View style={[{ borderRadius: radius, overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth * 2, borderColor: t.line }, style]}>
      <BlurView intensity={intensity} tint={t.light ? 'light' : 'dark'} style={[StyleSheet.absoluteFill, { zIndex: -1 }]} />
      {t.light
        ? <View style={[StyleSheet.absoluteFill, { backgroundColor: t.glass, zIndex: -1 }]} />
        : <LinearGradient colors={[GLASS.fillTop, GLASS.fillBottom]} style={[StyleSheet.absoluteFill, { zIndex: -1 }]} />}
      <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: edgeInset, right: edgeInset, height: 1, backgroundColor: t.light ? GLASS.edgeLight : GLASS.edge, zIndex: -1 }} />
      {children}
    </View>
  );
}

/** Kapsel-Umschalter mit gleitendem Glas-Pill (z. B. „Für dich / Fortlaufend“). */
export function Segmented<K extends string>({ options, value, onChange }: { options: { key: K; label: string }[]; value: K; onChange: (k: K) => void }) {
  const t = useTheme();
  const reduce = useReducedMotion();
  const [boxes, setBoxes] = useState<Record<string, { x: number; w: number }>>({});
  const x = useSharedValue(0);
  const w = useSharedValue(0);
  const box = boxes[value];
  useEffect(() => {
    if (!box) return;
    const cfg = reduce ? { duration: 0 } : undefined;
    x.value = cfg ? withTiming(box.x, cfg) : withSpring(box.x, MOTION.spring);
    w.value = cfg ? withTiming(box.w, cfg) : withSpring(box.w, MOTION.spring);
  }, [box?.x, box?.w, reduce, x, w]); // eslint-disable-line react-hooks/exhaustive-deps
  const pill = useAnimatedStyle(() => ({ width: w.value, transform: [{ translateX: x.value }] }));
  return (
    <Glass radius={RADIUS.pill} style={{ flexDirection: 'row', padding: 4 }}>
      {box && <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 4, height: TOUCH, borderRadius: TOUCH / 2, backgroundColor: t.ink }, pill]} />}
      {options.map((o) => {
        const on = o.key === value;
        return (
          <View key={o.key} onLayout={(e) => { const { x: lx, width } = e.nativeEvent.layout; setBoxes((b) => ({ ...b, [o.key]: { x: lx, w: width } })); }}>
            <Press label={o.label} selected={on} onPress={() => { if (!on) onChange(o.key); }} scaleTo={0.95}>
              <View style={{ height: TOUCH, paddingHorizontal: 20, borderRadius: TOUCH / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: !box && on ? t.ink : 'transparent' }}>
                <T kind={on ? 'bold' : 'medium'} style={{ fontSize: TYPE.label, color: on ? t.bg : t.ink }}>{o.label}</T>
              </View>
            </Press>
          </View>
        );
      })}
    </Glass>
  );
}

/** Druckbares Element: sinkt leicht ein (Feder), gibt Haptik nach Bedeutung, meldet Auswahl an Screenreader. */
export function Press({ children, onPress, style, haptic: h = 'tap', label, scaleTo = MOTION.pressScale, selected }: { children: ReactNode; onPress?: () => void; style?: StyleProp<ViewStyle>; haptic?: false | 'tap' | 'action' | 'success'; label?: string; scaleTo?: number; selected?: boolean }) {
  const s = useSharedValue(1);
  const a = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  const flat = StyleSheet.flatten(style) ?? {};
  const outer: ViewStyle = { flex: flat.flex, alignSelf: flat.alignSelf, width: flat.width === undefined ? undefined : flat.width };
  return (
    <Pressable
      style={outer}
      accessibilityRole="button"
      accessibilityLabel={label}
      aria-selected={selected}
      onPressIn={() => { s.value = withTiming(scaleTo, { duration: 90, easing: MOTION.easeOut }); }}
      onPressOut={() => { s.value = withSpring(1, MOTION.spring); }}
      onPress={() => { if (h) haptic[h](); onPress?.(); }}
      hitSlop={6}
    >
      <Animated.View style={[a, style]}>{children}</Animated.View>
    </Pressable>
  );
}

export function T({ children, style, kind = 'sans', numberOfLines }: { children: ReactNode; style?: StyleProp<TextStyle>; kind?: 'sans' | 'medium' | 'bold' | 'display' | 'serif' | 'serifBold' | 'caps'; numberOfLines?: number }) {
  const t = useTheme();
  const base: TextStyle = {
    sans: { fontFamily: FONT.sans, fontSize: 14 },
    medium: { fontFamily: FONT.sansMedium, fontSize: 14 },
    bold: { fontFamily: FONT.sansBold, fontSize: 14 },
    display: { fontFamily: FONT.display, fontSize: 26 },
    serif: { fontFamily: FONT.serif, fontSize: 20, lineHeight: 30 },
    serifBold: { fontFamily: FONT.serifBold, fontSize: 20, lineHeight: 30 },
    caps: { fontFamily: FONT.sansBold, fontSize: 12, letterSpacing: 0.2 },
  }[kind];
  return <Text numberOfLines={numberOfLines} style={[{ color: t.ink }, base, style]}>{children}</Text>;
}

type IconName = 'play' | 'pause' | 'prev' | 'next' | 'back' | 'down' | 'more' | 'book' | 'swipe' | 'compass' | 'library' | 'sliders' | 'settings' | 'heart' | 'share' | 'list' | 'headphones' | 'check' | 'close';
export function Icon({ name, size = 20, color, fill }: { name: IconName; size?: number; color?: string; fill?: string }) {
  const t = useTheme();
  const c = color ?? t.ink;
  const stroke = { stroke: c, strokeWidth: 1.6, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  const shapes: Record<IconName, ReactNode> = {
    play: <Path d="M8 5.5v13l10.5-6.5z" fill={c} />,
    pause: <><Rect x="7" y="5" width="3.6" height="14" rx="1.2" fill={c} /><Rect x="13.4" y="5" width="3.6" height="14" rx="1.2" fill={c} /></>,
    prev: <><Rect x="5.5" y="5.5" width="2" height="13" rx="1" fill={c} /><Path d="M19 5.8v12.4L9.4 12z" fill={c} /></>,
    next: <><Rect x="16.5" y="5.5" width="2" height="13" rx="1" fill={c} /><Path d="M5 5.8v12.4L14.6 12z" fill={c} /></>,
    back: <Path d="M15 5l-7 7 7 7" {...stroke} />,
    down: <Path d="M6 9l6 6 6-6" {...stroke} />,
    compass: <><Circle cx="12" cy="12" r="8.5" {...stroke} /><Path d="M15 9l-2 4-4 2 2-4z" {...stroke} /></>,
    library: <Path d="M4 5h5v14H4zM10 5h4v14h-4zM15.5 5.5l3.8-1 3 13.5-3.8 1z" {...stroke} />,
    sliders: <><Path d="M4 7h10M18 7h2M4 17h4M12 17h8" {...stroke} /><Circle cx="16" cy="7" r="2" {...stroke} /><Circle cx="10" cy="17" r="2" {...stroke} /></>,
    more: <><Circle cx="6" cy="12" r="1.4" fill={c} /><Circle cx="12" cy="12" r="1.4" fill={c} /><Circle cx="18" cy="12" r="1.4" fill={c} /></>,
    book: <Path d="M4 5.5h5.5A2.5 2.5 0 0 1 12 8v11a2 2 0 0 0-2-2H4zM20 5.5h-5.5A2.5 2.5 0 0 0 12 8v11a2 2 0 0 1 2-2h6z" {...stroke} />,
    swipe: <><Rect x="6" y="3.5" width="12" height="17" rx="3" {...stroke} /><Path d="M12 14.5V9.5M9.8 11.6 12 9.4l2.2 2.2" {...stroke} /></>,
    settings: <><Circle cx="12" cy="12" r="3" {...stroke} /><Path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7" {...stroke} /></>,
    heart: <Path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z" {...stroke} fill={fill ?? 'none'} />,
    share: <Path d="M12 15V3.5M7.5 8 12 3.5 16.5 8M5 12.5v7h14v-7" {...stroke} />,
    list: <Path d="M4.5 7h15M4.5 12h10M4.5 17h12.5" {...stroke} />,
    headphones: <Path d="M4 15v-3a8 8 0 0 1 16 0v3M4 15a2 2 0 0 1 2-2h1v7H6a2 2 0 0 1-2-2zM20 15a2 2 0 0 0-2-2h-1v7h1a2 2 0 0 0 2-2z" {...stroke} />,
    check: <Path d="M5 12.5l4.5 4.5L19 7.5" {...stroke} />,
    close: <Path d="M6 6l12 12M18 6 6 18" {...stroke} />,
  };
  return <Svg width={size} height={size} viewBox="0 0 24 24">{shapes[name]}</Svg>;
}

export function RoundButton({ icon, onPress, size = 44, label }: { icon: IconName; onPress?: () => void; size?: number; label: string }) {
  return (
    <Press onPress={onPress} label={label}>
      <Glass radius={size / 2} style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={size * 0.42} />
      </Glass>
    </Press>
  );
}
