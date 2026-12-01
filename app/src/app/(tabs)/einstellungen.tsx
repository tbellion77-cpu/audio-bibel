import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Glass, Icon, Press, T } from '../../components/ui';
import { AUDIO_BOOK, audioChapters, bookById, TRANSLATION, VOICE_NAME } from '../../data';
import { useSettings } from '../../state';
import { THEME_ORDER, THEMES } from '../../theme';

const RATES = [0.8, 0.9, 1, 1.1, 1.25];

export default function Einstellungen() {
  const { t, theme, rate, auto, set } = useSettings();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView style={{ flex: 1, backgroundColor: t.bg }} contentContainerStyle={{ paddingTop: insets.top + 14, paddingBottom: insets.bottom + 120, paddingHorizontal: 16 }}>
      <T kind="display" style={{ fontSize: 32, marginLeft: 4, marginBottom: 6 }}>Einstellungen</T>

      <Section title="Erscheinungsbild" />
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {THEME_ORDER.map((id) => {
          const x = THEMES[id];
          const on = id === theme;
          return (
            <Press key={id} label={x.name} style={{ flex: 1, alignItems: 'center' }} onPress={() => set({ theme: id })}>
              <View style={{ alignSelf: 'stretch', height: 96, borderRadius: 18, overflow: 'hidden', borderWidth: on ? 2 : 1, borderColor: on ? t.acc : t.line, shadowColor: x.glow, shadowOpacity: on ? 0.7 : 0, shadowRadius: 14 }}>
                <LinearGradient colors={[x.bg2, x.bg]} style={StyleSheet.absoluteFill} />
                <View style={{ alignSelf: 'center', marginTop: 16, width: 26, height: 26, borderRadius: 13, backgroundColor: x.acc, borderWidth: 3, borderColor: x.glow }} />
                <View style={{ marginHorizontal: 12, marginTop: 14, height: 3, borderRadius: 2, backgroundColor: x.ink, opacity: 0.6 }} />
                <View style={{ marginHorizontal: 12, marginTop: 5, width: '45%', height: 3, borderRadius: 2, backgroundColor: x.ink, opacity: 0.6 }} />
                {on && <View style={{ position: 'absolute', top: 6, right: 6, width: 18, height: 18, borderRadius: 9, backgroundColor: x.acc, alignItems: 'center', justifyContent: 'center' }}><Icon name="check" size={12} color={x.onAcc} /></View>}
              </View>
              <T style={{ fontSize: 10.5, lineHeight: 14, textAlign: 'center', marginTop: 6, color: on ? t.ink : t.mute }}>{x.name.replace(' & ', '\n& ')}</T>
            </Press>
          );
        })}
      </View>

      <Section title="Hören" />
      <Glass radius={20}>
        <Row label="Stimme" value={`${VOICE_NAME} · ElevenLabs`} />
        <Row label="Übersetzung" value={TRANSLATION} />
        <Row label="Tempo" value={`${rate.toLocaleString('de-DE')}×`} onPress={() => set({ rate: RATES[(RATES.indexOf(rate) + 1) % RATES.length] })} />
        <Row label="Automatisch weiter" right={<Toggle on={auto} />} onPress={() => set({ auto: !auto })} last />
      </Glass>

      <Section title="Offline" />
      <Glass radius={20}>
        <Row label="In der App enthalten" value={`${bookById(AUDIO_BOOK)?.name} · ${audioChapters().length} Kap.`} />
        <Row label="Bibeltext" value="Alle 66 Bücher" last />
      </Glass>

      <Section title="Über" />
      <Glass radius={20}>
        <Row label="Version" value="1.0 · Testversion" />
        <Row label="Text" value="Luther 1912 · gemeinfrei" last />
      </Glass>
    </ScrollView>
  );
}

function Section({ title }: { title: string }) {
  const t = useSettings().t;
  return <T kind="caps" style={{ color: t.mute, marginTop: 24, marginBottom: 10, marginLeft: 6 }}>{title}</T>;
}

function Row({ label, value, right, onPress, last }: { label: string; value?: string; right?: React.ReactNode; onPress?: () => void; last?: boolean }) {
  const t = useSettings().t;
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', minHeight: 50, paddingHorizontal: 16, borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth, borderColor: t.line, backgroundColor: pressed ? t.glass : 'transparent' })}>
      <T style={{ flex: 1, fontSize: 14 }}>{label}</T>
      {right ?? <T style={{ fontSize: 13, color: t.mute }}>{value}{onPress ? '  ›' : ''}</T>}
    </Pressable>
  );
}

function Toggle({ on }: { on: boolean }) {
  const t = useSettings().t;
  return (
    <View style={{ width: 44, height: 26, borderRadius: 13, padding: 3, backgroundColor: on ? t.acc : t.line, alignItems: on ? 'flex-end' : 'flex-start' }}>
      <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: '#fff' }} />
    </View>
  );
}
