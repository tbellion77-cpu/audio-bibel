import { Redirect, router } from 'expo-router';
import { View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Backdrop, EASE_OUT } from '../components/Backdrop';
import { Glass, Press, T } from '../components/ui';
import { useSettings } from '../state';

const enter = (i: number) => FadeInDown.delay(300 + i * 70).duration(520).easing(EASE_OUT);

export default function Onboarding() {
  const { t, onboarded, set } = useSettings();
  const insets = useSafeAreaInsets();
  if (onboarded) return <Redirect href="/(tabs)" />;

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <Backdrop image="sinai" shade={0.96} particles={18} />
      <Animated.View entering={FadeInDown.delay(150).duration(520).easing(EASE_OUT)} style={{ position: 'absolute', left: 16, right: 16, bottom: insets.bottom + 16 }}>
        <Glass radius={32} intensity={40} style={{ paddingHorizontal: 24, paddingTop: 26, paddingBottom: 18, alignItems: 'center' }}>
          <Animated.View entering={enter(0)} style={{ flexDirection: 'row', gap: 6, marginBottom: 18 }}>
            <View style={{ width: 20, height: 6, borderRadius: 3, backgroundColor: t.acc }} />
            <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: t.line }} />
            <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: t.line }} />
          </Animated.View>
          <Animated.View entering={enter(1)}>
            <T kind="display" style={{ fontSize: 31, lineHeight: 38, textAlign: 'center' }}>Das Wort,{'\n'}das zu dir spricht</T>
          </Animated.View>
          <Animated.View entering={enter(2)}>
            <T style={{ color: t.mute, fontSize: 15, lineHeight: 22, textAlign: 'center', marginTop: 12, marginBottom: 22 }}>
              Die Heilige Schrift, gelesen von einer ruhigen Stimme. Hören, mitlesen, wischen – auch ganz ohne Netz.
            </T>
          </Animated.View>
          <Animated.View entering={enter(3)} style={{ alignSelf: 'stretch' }}>
            <Press label="Beginnen" style={{ alignSelf: 'stretch' }} onPress={() => { set({ onboarded: true }); router.replace('/(tabs)'); }}>
              <View style={{ height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', backgroundColor: t.acc }}>
                <T kind="medium" style={{ color: t.onAcc, fontSize: 16 }}>Beginnen</T>
              </View>
            </Press>
          </Animated.View>
        </Glass>
      </Animated.View>
    </View>
  );
}
