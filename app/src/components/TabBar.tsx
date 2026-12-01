import type { BottomTabBarProps } from 'expo-router/tabs';
import { router } from 'expo-router';
import { View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { bookById, AUDIO_BOOK, VOICE_NAME } from '../data';
import { useAudio, useTheme } from '../state';
import { Glass, Icon, Press, T } from './ui';

const TABS: Record<string, { label: string; icon: 'swipe' | 'book' | 'settings' }> = {
  index: { label: 'Entdecken', icon: 'swipe' },
  bibliothek: { label: 'Bibliothek', icon: 'book' },
  einstellungen: { label: 'Einstellungen', icon: 'settings' },
};

export function TabBar({ state, navigateToTab }: BottomTabBarProps) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const onFeed = state.routes[state.index]?.name === 'index';
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingBottom: Math.max(insets.bottom, 12), paddingHorizontal: 16, gap: 10 }}>
      {!onFeed && <MiniPlayer />}
      <Glass radius={30} intensity={45} style={{ flexDirection: 'row', height: 60, alignItems: 'center', justifyContent: 'space-around', paddingHorizontal: 8 }}>
        {state.routes.map((r, i) => {
          const meta = TABS[r.name];
          if (!meta) return null;
          const on = state.index === i;
          return (
            <Press key={r.key} label={meta.label} onPress={() => { if (!on) navigateToTab(r.key); }} style={{ alignItems: 'center', paddingHorizontal: 14, paddingVertical: 6, gap: 3 }}>
              <Icon name={meta.icon} size={21} color={on ? t.glow : t.mute} />
              <T kind="medium" style={{ fontSize: 10, color: on ? t.ink : t.mute }}>{meta.label}</T>
            </Press>
          );
        })}
      </Glass>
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
        <Glass radius={22} intensity={45} style={{ height: 58, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, gap: 12 }}>
          <View style={{ width: 34, height: 34, borderRadius: 17, borderWidth: 1.5, borderColor: t.acc, alignItems: 'center', justifyContent: 'center' }}>
            <T kind="serifBold" style={{ fontSize: 16, lineHeight: 20 }}>{a.chapter}</T>
          </View>
          <View style={{ flex: 1 }}>
            <T kind="medium" numberOfLines={1}>{bookById(AUDIO_BOOK)?.name} {a.chapter} · Vers {a.verse}</T>
            <T style={{ fontSize: 11.5, color: t.mute }}>{VOICE_NAME} · Luther 1912</T>
          </View>
          <Press onPress={a.toggle} label={a.playing ? 'Pause' : 'Abspielen'}>
            <View style={{ width: 38, height: 38, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={a.playing ? 'pause' : 'play'} size={20} />
            </View>
          </Press>
          <View style={{ position: 'absolute', left: 14, right: 14, bottom: 0, height: 2, backgroundColor: t.line }}>
            <View style={{ width: `${pct * 100}%`, height: 2, backgroundColor: t.glow }} />
          </View>
        </Glass>
      </Press>
    </Animated.View>
  );
}
