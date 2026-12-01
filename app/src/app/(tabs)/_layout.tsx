import { Tabs } from 'expo-router/tabs';
import { TabBar } from '../../components/TabBar';
import { useTheme } from '../../state';

export default function TabsLayout() {
  const t = useTheme();
  return (
    <Tabs tabBar={(p) => <TabBar {...p} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: t.bg } }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="bibliothek" />
      <Tabs.Screen name="einstellungen" />
    </Tabs>
  );
}
