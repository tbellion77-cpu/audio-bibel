import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Backdrop } from '../../components/Backdrop';
import { Glass, Icon, Press, T } from '../../components/ui';
import { AUDIO_BOOK, BIBLE, BOOK_TITLES, audioChapters, hasAudio, VOICE_NAME } from '../../data';
import { useAudio, useTheme } from '../../state';

export default function Bibliothek() {
  const t = useTheme();
  const a = useAudio();
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<'AT' | 'NT'>('AT');
  const books = BIBLE.filter((b) => b.t === tab);
  const featured = BIBLE.find((b) => b.id === AUDIO_BOOK);
  const minutes = audioChapters().length * 3;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: t.bg }} contentContainerStyle={{ paddingTop: insets.top + 14, paddingBottom: insets.bottom + 170, paddingHorizontal: 16 }} showsVerticalScrollIndicator={false}>
      <T kind="caps" style={{ color: t.mute, marginLeft: 4 }}>Luther 1912</T>
      <T kind="display" style={{ fontSize: 32, marginLeft: 4, marginTop: 2, marginBottom: 16 }}>Bibliothek</T>

      {featured && (
        <Animated.View entering={FadeInDown.duration(600)}>
          <Press label={`${featured.name} hören`} scaleTo={0.98} onPress={() => router.push({ pathname: '/buch/[id]', params: { id: featured.id } })}>
            <View style={{ height: 210, borderRadius: 28, overflow: 'hidden', borderWidth: 1, borderColor: t.line }}>
              <Backdrop image="scroll" shade={0.95} particles={8} />
              <View style={{ position: 'absolute', left: 20, right: 20, bottom: 18 }}>
                <T kind="caps" style={{ color: t.glow }}>Hörbuch · {VOICE_NAME}</T>
                <T kind="display" style={{ fontSize: 26, marginTop: 4 }}>{BOOK_TITLES[featured.id] ?? featured.name}</T>
                <T style={{ color: t.mute, fontSize: 12.5, marginTop: 10, marginRight: 60 }}>{audioChapters().length} von {featured.c.length} Kapiteln · ca. {minutes} Min. · offline</T>
              </View>
            </View>
          </Press>
          <View style={{ position: 'absolute', right: 18, bottom: 16 }}>
            <Press label="Hörbuch abspielen" onPress={() => { a.playChapter(a.chapter ?? audioChapters()[0] ?? 1, 1); router.push('/player'); }}>
              <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: t.acc, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="play" size={19} color={t.onAcc} />
              </View>
            </Press>
          </View>
        </Animated.View>
      )}

      <View style={{ flexDirection: 'row', marginTop: 22, marginBottom: 12, padding: 4, borderRadius: 16, backgroundColor: t.glass, borderWidth: 1, borderColor: t.line }}>
        {(['AT', 'NT'] as const).map((x) => (
          <Pressable key={x} onPress={() => setTab(x)} style={{ flex: 1, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: tab === x ? t.acc : 'transparent' }}>
            <T kind="medium" style={{ fontSize: 13, color: tab === x ? t.onAcc : t.mute }}>{x === 'AT' ? 'Altes Testament' : 'Neues Testament'}</T>
          </Pressable>
        ))}
      </View>

      <Glass radius={22}>
        {books.map((b, i) => (
          <Pressable key={b.id} onPress={() => router.push({ pathname: '/buch/[id]', params: { id: b.id } })}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, height: 54, borderTopWidth: i ? StyleSheet.hairlineWidth : 0, borderColor: t.line, backgroundColor: pressed ? t.glass : 'transparent' })}>
            <T kind="serifBold" style={{ fontSize: 19, flex: 1 }}>{b.name}</T>
            {hasAudio(b.id) && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginRight: 10, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10, backgroundColor: `${t.acc}30` }}><Icon name="headphones" size={12} color={t.glow} /><T style={{ fontSize: 10.5, color: t.glow }}>Hörbuch</T></View>}
            <T style={{ fontSize: 12, color: t.mute }}>{b.c.length} Kap.</T>
          </Pressable>
        ))}
      </Glass>
    </ScrollView>
  );
}
