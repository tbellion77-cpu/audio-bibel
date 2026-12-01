import { router, useIsFocused } from 'expo-router';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Platform, Pressable, Share, StyleSheet, Text, View, useWindowDimensions, type ListViewToken } from 'react-native';
import Animated, { FadeIn, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Backdrop, EASE_OUT } from '../../components/Backdrop';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Wave } from '../../components/Wave';
import { Glass, Icon, Press, T } from '../../components/ui';
import { AUDIO_BOOK, bookById, feedItems, VOICE_NAME, type FeedItem } from '../../data';
import { useAudio, useSettings } from '../../state';
import { FONT, type Theme } from '../../theme';

export default function Entdecken() {
  const { t, auto } = useSettings();
  const a = useAudio();
  const { height, width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const [mode, setMode] = useState<'fy' | 'seq'>('fy');
  const items = useMemo(() => feedItems(mode === 'fy'), [mode]);
  const [active, setActive] = useState(0);
  const [started, setStarted] = useState(Platform.OS !== 'web');
  const [paused, setPaused] = useState(false);
  const [liked, setLiked] = useState<Record<string, boolean>>({});
  const list = useRef<FlatList<FeedItem>>(null);
  const bookName = bookById(AUDIO_BOOK)?.name ?? '';

  const advance = useCallback((from: number) => {
    if (from + 1 < items.length) setTimeout(() => list.current?.scrollToIndex({ index: from + 1, animated: true }), 1100);
  }, [items.length]);

  useEffect(() => {
    if (!focused) { if (a.clip) a.pause(); return; }
    if (!started || paused) return;
    const it = items[active];
    if (it) a.playVerse(it.chapter, it.verse, () => { if (auto) advance(active); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, focused, started, paused, mode]);

  const onViewable = useRef(({ viewableItems }: { viewableItems: ListViewToken[] }) => {
    const v = viewableItems.find((x) => x.isViewable);
    if (v?.index != null) setActive(v.index);
  }).current;

  const current = items[active];
  const speaking = !!a.clip && a.playing;
  const key = (it: FeedItem) => `${it.chapter}:${it.verse}`;

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <FlatList
        ref={list}
        data={items}
        keyExtractor={key}
        pagingEnabled
        snapToInterval={height}
        decelerationRate="fast"
        showsVerticalScrollIndicator={false}
        onViewableItemsChanged={onViewable}
        viewabilityConfig={{ itemVisiblePercentThreshold: 60 }}
        getItemLayout={(_, i) => ({ length: height, offset: height * i, index: i })}
        windowSize={3}
        initialNumToRender={2}
        renderItem={({ item, index }) => (
          <Card item={item} index={index} t={t} height={height} width={width} on={index === active}
            word={a.clip && a.clip.chapter === item.chapter && a.clip.verse === item.verse ? a.word : index === active ? -1 : -2}
            onTap={() => { setPaused((p) => { const n = !p; if (n) a.pause(); return n; }); }} />
        )}
      />

      <View pointerEvents="box-none" style={[styles.top, { paddingTop: insets.top + 8 }]}>
        <View style={{ flexDirection: 'row', gap: 22 }}>
          {(['fy', 'seq'] as const).map((m) => (
            <Pressable key={m} onPress={() => { setMode(m); setActive(0); list.current?.scrollToOffset({ offset: 0, animated: false }); }}>
              <T kind="medium" style={{ fontSize: 15, color: mode === m ? t.ink : t.mute }}>{m === 'fy' ? 'Für dich' : 'Fortlaufend'}</T>
              <View style={{ height: 2, marginTop: 5, borderRadius: 1, backgroundColor: mode === m ? t.acc : 'transparent' }} />
            </Pressable>
          ))}
        </View>
      </View>

      <View pointerEvents="box-none" style={[styles.side, { bottom: insets.bottom + 200 }]}>
        <SideButton icon="heart" label={current && liked[key(current)] ? 'Gemerkt' : 'Merken'} fill={current && liked[key(current)] ? t.glow : undefined}
          onPress={() => current && setLiked((l) => ({ ...l, [key(current)]: !l[key(current)] }))} />
        <SideButton icon="book" label="Kapitel" onPress={() => current && (a.playChapter(current.chapter, current.verse), router.push('/lesen'))} />
        <SideButton icon="share" label="Teilen" onPress={() => current && Share.share({ message: `„${current.text}“ – ${bookName} ${current.chapter},${current.verse} (Luther 1912)` }).catch(() => {})} />
      </View>

      <View pointerEvents="box-none" style={{ position: 'absolute', left: 22, right: 22, bottom: insets.bottom + 92 }}>
        <Wave active={speaking} pulse={a.word} height={40} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: t.acc }} />
            <T style={{ fontSize: 12, color: t.mute }}>{VOICE_NAME} liest</T>
          </View>
          <T style={{ fontSize: 12, color: t.mute }}>Auto-Weiter <Text style={{ color: t.glow }}>{auto ? 'an' : 'aus'}</Text></T>
        </View>
      </View>

      {paused && started && (
        <Animated.View entering={FadeIn.duration(150)} pointerEvents="none" style={styles.center}>
          <Glass radius={36} style={{ width: 72, height: 72, alignItems: 'center', justifyContent: 'center' }}><Icon name="pause" size={26} /></Glass>
        </Animated.View>
      )}

      {!started && (
        <Pressable style={[StyleSheet.absoluteFill, styles.center, { backgroundColor: 'rgba(8,6,4,0.55)' }]} onPress={() => setStarted(true)}>
          <View style={{ width: 88, height: 88, borderRadius: 44, borderWidth: 2, borderColor: t.acc, alignItems: 'center', justifyContent: 'center', marginBottom: 16, shadowColor: t.glow, shadowOpacity: 0.8, shadowRadius: 24 }}>
            <Icon name="play" size={30} />
          </View>
          <T kind="display" style={{ fontSize: 22 }}>Tippen zum Hören</T>
          <T style={{ color: t.mute, fontSize: 12.5, marginTop: 6 }}>Danach liest {VOICE_NAME} jeden Vers von selbst</T>
        </Pressable>
      )}
    </View>
  );
}

const FEED_IMAGES = ['scroll', 'olive', 'rays', 'water', 'stars', 'psalm', 'smoke', 'temple', 'hero'] as const;

const Card = memo(function Card({ item, index, t, height, width, on, word, onTap }: { item: FeedItem; index: number; t: Theme; height: number; width: number; on: boolean; word: number; onTap: () => void }) {
  const show = useSharedValue(on ? 1 : 0);
  useEffect(() => { show.value = on ? withTiming(1, { duration: 520, easing: EASE_OUT }) : 0; }, [on, show]);
  const txtS = useAnimatedStyle(() => ({ opacity: show.value, transform: [{ translateY: (1 - show.value) * 14 }] }));
  const words = item.text.split(' ');
  const fontSize = item.text.length > 160 ? 25 : item.text.length > 100 ? 28 : 31;
  return (
    <Pressable onPress={onTap} accessibilityLabel={`${item.text}. Tippen zum Pausieren`} style={{ height, width, justifyContent: 'center', overflow: 'hidden', backgroundColor: t.bg }}>
      <Backdrop image={FEED_IMAGES[index % FEED_IMAGES.length]} active={on} particles={on ? 12 : 0} shade={0.9} />
      <Animated.View style={[{ paddingLeft: 28, paddingRight: 84, paddingBottom: 70 }, txtS]}>
        <Text style={{ fontFamily: FONT.serif, fontSize, lineHeight: fontSize * 1.3 }}>
          {words.map((w, k) => (
            <Text key={k} style={{ color: word === -2 || k > word ? `${t.ink}8c` : k === word ? t.glow : t.ink, textShadowColor: k === word ? t.glow : 'transparent', textShadowRadius: k === word ? 14 : 0 }}>
              {w}{k < words.length - 1 ? ' ' : ''}
            </Text>
          ))}
        </Text>
        <T kind="caps" style={{ color: t.glow, marginTop: 18 }}>{bookById(AUDIO_BOOK)?.name} {item.chapter},{item.verse}</T>
      </Animated.View>
    </Pressable>
  );
});

function SideButton({ icon, label, onPress, fill }: { icon: 'heart' | 'book' | 'share'; label: string; onPress: () => void; fill?: string }) {
  const t = useSettings().t;
  return (
    <View style={{ alignItems: 'center', gap: 5 }}>
      <Press onPress={onPress} label={label} scaleTo={0.86}>
        <Glass radius={24} style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={icon} size={21} color={fill ?? t.ink} fill={fill} />
        </Glass>
      </Press>
      <T style={{ fontSize: 10.5, color: t.mute }}>{label}</T>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { position: 'absolute', top: 0, left: 0, right: 0, alignItems: 'center' },
  side: { position: 'absolute', right: 14, gap: 16, alignItems: 'center' },
  center: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, alignItems: 'center', justifyContent: 'center' },
});
