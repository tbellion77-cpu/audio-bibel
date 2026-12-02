import { router, useIsFocused } from 'expo-router';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Platform, Pressable, Share, StyleSheet, Text, View, useWindowDimensions, type ListViewToken } from 'react-native';
import Animated, { FadeIn, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { Equalizer } from '../../components/Equalizer';
import { MOTION, TOUCH } from '../../design';
import { Backdrop, EASE_OUT } from '../../components/Backdrop';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { TAB_HEIGHT } from '../../components/TabBar';
import { Glass, Icon, Press, Segmented, T } from '../../components/ui';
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
        <Segmented value={mode} onChange={(m) => { setMode(m); setActive(0); list.current?.scrollToOffset({ offset: 0, animated: false }); }}
          options={[{ key: 'fy', label: 'Für dich' }, { key: 'seq', label: 'Fortlaufend' }]} />
      </View>

      <View pointerEvents="box-none" style={[styles.side, { bottom: insets.bottom + TAB_HEIGHT + 104 }]}>
        <Glass radius={26} intensity={50} style={{ padding: 4, gap: 2 }}>
          <SideButton icon="heart" label={current && liked[key(current)] ? 'Gemerkt' : 'Merken'} fill={current && liked[key(current)] ? t.glow : undefined}
            haptic="success" pop onPress={() => current && setLiked((l) => ({ ...l, [key(current)]: !l[key(current)] }))} />
          <SideButton icon="book" label="Kapitel mitlesen" onPress={() => current && (a.playChapter(current.chapter, current.verse), router.push('/lesen'))} />
          <SideButton icon="share" label="Teilen" onPress={() => current && Share.share({ message: `„${current.text}“ – ${bookName} ${current.chapter},${current.verse} (Luther 1912)` }).catch(() => {})} />
        </Glass>
      </View>

      <View pointerEvents="box-none" style={{ position: 'absolute', left: 16, right: 16, bottom: Math.max(insets.bottom, 14) + TAB_HEIGHT + 10 }}>
        <Glass radius={28} intensity={50} style={{ height: 56, flexDirection: 'row', alignItems: 'center', paddingLeft: 8, paddingRight: 6, gap: 10 }}>
          <View style={{ width: 40, height: 40, borderRadius: 20, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
            <Image source={t.img[FEED_IMAGES[active % FEED_IMAGES.length]]} style={StyleSheet.absoluteFill} contentFit="cover" transition={MOTION.base} />
            <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.35)' }]} />
            <Equalizer active={speaking} color="#ffffff" size={16} />
          </View>
          <View style={{ flex: 1 }}>
            <T kind="bold" style={{ fontSize: 13 }}>{VOICE_NAME} {speaking ? 'liest' : paused ? 'pausiert' : 'bereit'}</T>
            <T style={{ fontSize: 12, color: t.mute }} numberOfLines={1}>{current ? `${bookName} ${current.chapter},${current.verse}` : ''} · Auto-Weiter <Text style={{ color: t.glow }}>{auto ? 'an' : 'aus'}</Text></T>
          </View>
          <Press haptic="action" label={paused || !speaking ? 'Abspielen' : 'Pause'} onPress={() => { if (!started) { setStarted(true); return; } setPaused((p) => { const n = !p; if (n) a.pause(); return n; }); }}>
            <View style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Icon name={paused || !started ? 'play' : 'pause'} size={20} /></View>
          </Press>
        </Glass>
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

const FEED_IMAGES = ['sea', 'sinai', 'wheat', 'dunes', 'arch', 'lamp', 'olive', 'rays', 'water', 'stars', 'scroll', 'smoke'] as const;

const Card = memo(function Card({ item, index, t, height, width, on, word, onTap }: { item: FeedItem; index: number; t: Theme; height: number; width: number; on: boolean; word: number; onTap: () => void }) {
  const show = useSharedValue(on ? 1 : 0);
  useEffect(() => { show.value = on ? withTiming(1, { duration: 520, easing: EASE_OUT }) : 0; }, [on, show]);
  const txtS = useAnimatedStyle(() => ({ opacity: show.value, transform: [{ translateY: (1 - show.value) * 14 }] }));
  const words = item.text.split(' ');
  const fontSize = item.text.length > 160 ? 27 : item.text.length > 100 ? 31 : 35;
  const bottomPad = useSafeAreaInsets().bottom + 210;
  return (
    <Pressable onPress={onTap} accessibilityLabel={`${item.text}. Tippen zum Pausieren`} style={{ height, width, justifyContent: 'center', overflow: 'hidden', backgroundColor: t.bg }}>
      <Backdrop image={FEED_IMAGES[index % FEED_IMAGES.length]} active={on} particles={on ? 10 : 0} shade={0.94} />
      <Animated.View style={[{ position: 'absolute', left: 24, right: 84, bottom: bottomPad }, txtS]}>
        <T kind="caps" style={{ color: `${t.ink}c7`, marginBottom: 14 }}>{bookById(AUDIO_BOOK)?.name} {item.chapter},{item.verse}</T>
        <Text style={{ fontFamily: FONT.serif, fontSize, lineHeight: fontSize * 1.12, letterSpacing: -0.2 }}>
          {words.map((w, k) => (
            <Text key={k} style={{ color: word === -2 || k > word ? `${t.ink}73` : t.ink, textShadowColor: k === word ? t.glow : 'transparent', textShadowRadius: k === word ? 16 : 0 }}>
              {w}{k < words.length - 1 ? ' ' : ''}
            </Text>
          ))}
        </Text>
      </Animated.View>
    </Pressable>
  );
});

function SideButton({ icon, label, onPress, fill, haptic: h = 'tap', pop }: { icon: 'heart' | 'book' | 'share'; label: string; onPress: () => void; fill?: string; haptic?: 'tap' | 'success'; pop?: boolean }) {
  const t = useSettings().t;
  const k = useSharedValue(1);
  useEffect(() => {
    if (pop && fill) k.value = withSequence(withTiming(1.28, { duration: MOTION.fast, easing: MOTION.easeOut }), withSpring(1, MOTION.spring));
  }, [fill, pop, k]);
  const s = useAnimatedStyle(() => ({ transform: [{ scale: k.value }] }));
  return (
    <Press onPress={onPress} label={label} haptic={h} selected={pop ? !!fill : undefined} scaleTo={0.86}>
      <Animated.View style={[{ width: TOUCH, height: TOUCH, alignItems: 'center', justifyContent: 'center' }, s]}>
        <Icon name={icon} size={21} color={fill ?? t.ink} fill={fill} />
      </Animated.View>
    </Press>
  );
}

const styles = StyleSheet.create({
  top: { position: 'absolute', top: 0, left: 0, right: 0, alignItems: 'center' },
  side: { position: 'absolute', right: 14, alignItems: 'center' },
  center: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, alignItems: 'center', justifyContent: 'center' },
});
