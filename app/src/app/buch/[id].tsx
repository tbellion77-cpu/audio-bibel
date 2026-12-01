import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Glass, Icon, Press, RoundButton, T } from '../../components/ui';
import { bookById, hasAudio, VOICE_NAME } from '../../data';
import { useAudio, useTheme } from '../../state';

export default function Buch() {
  const t = useTheme();
  const a = useAudio();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const book = bookById(id);
  if (!book) return null;
  const anyAudio = hasAudio(book.id);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: t.bg }} contentContainerStyle={{ paddingTop: insets.top + 6, paddingBottom: insets.bottom + 40, paddingHorizontal: 16 }}>
      <RoundButton icon="back" label="Zurück" onPress={() => router.back()} />
      <T kind="caps" style={{ color: t.glow, marginTop: 18, marginLeft: 2 }}>{book.t === 'AT' ? 'Altes Testament' : 'Neues Testament'}</T>
      <T kind="display" style={{ fontSize: 34, marginTop: 2, marginLeft: 2 }}>{book.name}</T>
      <T style={{ color: t.mute, fontSize: 13, marginTop: 6, marginLeft: 2, marginBottom: 20 }}>
        {book.c.length} Kapitel · {anyAudio ? `gelesen von ${VOICE_NAME}` : 'Text · Stimme folgt'}
      </T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {book.c.map((_, i) => {
          const c = i + 1;
          const audio = hasAudio(book.id, c);
          const current = audio && a.chapter === c;
          return (
            <Animated.View key={c} entering={FadeIn.delay(Math.min(i, 30) * 12)}>
              <Press label={`Kapitel ${c}`} scaleTo={0.92} onPress={() => {
                if (audio) { if (!current) a.playChapter(c, 1); router.push('/player'); }
                else router.push({ pathname: '/lesen', params: { book: book.id, chapter: String(c) } });
              }}>
                <Glass radius={18} style={{ width: 62, height: 62, alignItems: 'center', justifyContent: 'center', borderColor: current ? t.acc : t.line }}>
                  <T kind="serifBold" style={{ fontSize: 22, lineHeight: 26 }}>{c}</T>
                  {audio && <View style={{ position: 'absolute', top: 6, right: 6 }}><Icon name="headphones" size={11} color={t.glow} /></View>}
                </Glass>
              </Press>
            </Animated.View>
          );
        })}
      </View>
      {anyAudio && <T style={{ color: t.mute, fontSize: 12, marginTop: 18, textAlign: 'center' }}>Kapitel ohne Kopfhörer-Symbol werden gerade vertont.</T>}
    </ScrollView>
  );
}
