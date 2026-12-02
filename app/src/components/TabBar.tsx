import type { BottomTabBarProps } from 'expo-router/tabs';
import { router } from 'expo-router';
import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { MOTION, TYPE } from '../design';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { bookById, AUDIO_BOOK, fmt, VOICE_NAME } from '../data';
import { useAudio, useTheme } from '../state';
import { Glass, Icon, Press, T } from './ui';

const TABS: Record<string, { label: string; icon: 'compass' | 'library' | 'sliders' }> = {
  index: { label: 'Entdecken', icon: 'compass' },
  bibliothek: { label: 'Bibliothek', icon: 'library' },
  einstellungen: { label: 'Mehr', icon: 'sliders' },
};

export const TAB_HEIGHT = 60;

/** Lumen Glass: Tab-Kapsel plus runde „Jetzt hören“-Taste daneben. */
export function TabBar({ state, navigateToTab }: BottomTabBarProps) {
  const t = useTheme();
  const a = useAudio();
  const insets = useSafeAreaInsets();
  const onFeed = state.routes[state.index]?.name === 'index';
  const routes = state.routes.filter((r) => TABS[r.name]);
  const activeIdx = routes.findIndex((r) => r.key === state.routes[state.index]?.key);
  const [barW, setBarW] = useState(0);
  const segW = (barW - 8) / Math.max(routes.length, 1);
  const x = useSharedValue(0);
  useEffect(() => { x.value = withSpring(activeIdx * segW, MOTION.spring); }, [activeIdx, segW, x]);
  const pillS = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingBottom: Math.max(insets.bottom, 14), paddingHorizontal: 16, gap: 10 }}>
      {!onFeed && <MiniPlayer />}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Glass radius={TAB_HEIGHT / 2} intensity={50} style={{ flex: 1, flexDirection: 'row', height: TAB_HEIGHT, padding: 4 }}>
          <View style={StyleSheet.absoluteFill} pointerEvents="none" onLayout={(e) => setBarW(e.nativeEvent.layout.width)} />
          {barW > 0 && <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 4, left: 4, height: TAB_HEIGHT - 8, width: segW, borderRadius: (TAB_HEIGHT - 8) / 2, backgroundColor: 'rgba(255,255,255,0.16)' }, pillS]} />}
          {routes.map((r, i) => {
            const meta = TABS[r.name];
            const on = activeIdx === i;
            return (
              <Press key={r.key} label={meta.label} selected={on} onPress={() => { if (!on) navigateToTab(r.key); }} scaleTo={0.94} style={{ flex: 1 }}>
                <View style={{ height: TAB_HEIGHT - 8, alignItems: 'center', justifyContent: 'center', gap: 2 }}>
                  <Icon name={meta.icon} size={20} color={on ? t.glow : t.mute} />
                  <T kind={on ? 'bold' : 'medium'} style={{ fontSize: TYPE.micro, color: on ? t.ink : t.mute }}>{meta.label}</T>
                </View>
              </Press>
            );
          })}
        </Glass>
        <Press label="Jetzt hören" haptic="action" scaleTo={0.92} onPress={() => { if (!a.chapter) a.playChapter(1, 1); router.push('/player'); }}>
          <Glass radius={TAB_HEIGHT / 2} intensity={50} style={{ width: TAB_HEIGHT, height: TAB_HEIGHT, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="headphones" size={22} color={a.chapter && !a.clip && a.playing ? t.glow : t.ink} />
          </Glass>
        </Press>
      </View>
    </View>
  );
}

export function MiniPlayer() {
  const t = useTheme();
  const a = useAudio();
  if (!a.chapter || a.clip) return null;
  const pct = a.duration ? a.time / a.duration : 0;
  return (
    <Animated.View entering={FadeInDown.springify().damping(18)} exiting={FadeOutDown.duration(180)}>
      <Press onPress={() => router.push('/player')} label="Player öffnen" scaleTo={0.98}>
        <Glass radius={28} intensity={50} style={{ height: 56, flexDirection: 'row', alignItems: 'center', paddingLeft: 8, paddingRight: 6, gap: 10 }}>
          <Image source={t.img.sinai} style={{ width: 40, height: 40, borderRadius: 20 }} contentFit="cover" />
          <View style={{ flex: 1 }}>
            <T kind="bold" numberOfLines={1} style={{ fontSize: 13 }}>{bookById(AUDIO_BOOK)?.name} {a.chapter} · Vers {a.verse}</T>
            <T style={{ fontSize: 12, color: t.mute }}>{VOICE_NAME} · {fmt(a.time)}</T>
          </View>
          <Press onPress={a.toggle} haptic="action" label={a.playing ? 'Pause' : 'Abspielen'}>
            <View style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={a.playing ? 'pause' : 'play'} size={20} />
            </View>
          </Press>
          <View style={{ position: 'absolute', left: 24, right: 24, bottom: 0, height: 2, backgroundColor: t.line }}>
            <View style={{ width: `${pct * 100}%`, height: 2, backgroundColor: t.glow }} />
          </View>
        </Glass>
      </Press>
    </Animated.View>
  );
}
