import { ActivityIndicator, Text, View, type ColorValue } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { DarkTheme, ThemeProvider } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { useFonts, RussoOne_400Regular } from '@expo-google-fonts/russo-one';
import { Exo2_400Regular, Exo2_500Medium, Exo2_700Bold } from '@expo-google-fonts/exo-2';
import { GameProvider, useGame } from '../state/GameContext';
import Onboarding from '../components/Onboarding';
import { activeQuests } from '../game/logic';
import { C, F } from '../theme';

const theme = { ...DarkTheme, colors: { ...DarkTheme.colors, background: C.bg, card: '#060b16', border: '#2bc6ff33', primary: C.cy, text: C.ink } };

const Icon = ({ glyph, color }: { glyph: string; color: ColorValue }) => (
  <Text style={{ color, fontFamily: F.d, fontSize: 18, lineHeight: 22 }}>{glyph}</Text>
);

function AppTabs() {
  const { g, apply, enableNotifications } = useGame();
  if (!g) return <View style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={C.cy} /></View>;
  const left = activeQuests(g).filter(q => q.c < q.n).length + (g.eq?.state === 'on' ? 1 : 0);
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Tabs
        screenOptions={{
          headerShown: false,
          sceneStyle: { backgroundColor: C.bg },
          tabBarStyle: { backgroundColor: '#060b16', borderTopColor: '#2bc6ff33' },
          tabBarActiveTintColor: C.cy,
          tabBarInactiveTintColor: '#5f7d92',
          tabBarLabelStyle: { fontFamily: F.m, fontSize: 11 },
        }}>
        <Tabs.Screen name="index" options={{ title: 'Статус', tabBarIcon: ({ color }) => <Icon glyph="◈" color={color} /> }} />
        <Tabs.Screen name="quests" options={{ title: 'Завдання', tabBarBadge: left || undefined, tabBarBadgeStyle: { backgroundColor: C.red, fontFamily: F.b }, tabBarIcon: ({ color }) => <Icon glyph="!" color={color} /> }} />
        <Tabs.Screen name="dungeon" options={{ title: 'Брама', tabBarBadge: g.gate?.state === 'open' ? '•' : undefined, tabBarBadgeStyle: { backgroundColor: C.vio }, tabBarIcon: ({ color }) => <Icon glyph="▣" color={color} /> }} />
        <Tabs.Screen name="arsenal" options={{ title: 'Арсенал', tabBarIcon: ({ color }) => <Icon glyph="◆" color={color} /> }} />
        <Tabs.Screen name="more" options={{ title: 'Ще', tabBarIcon: ({ color }) => <Icon glyph="≡" color={color} /> }} />
      </Tabs>
      {!g.onboarded && <Onboarding g={g} apply={apply} enableNotifications={enableNotifications} />}
    </View>
  );
}

export default function RootLayout() {
  const [fonts] = useFonts({ RussoOne_400Regular, Exo2_400Regular, Exo2_500Medium, Exo2_700Bold });
  return (
    <SafeAreaProvider>
      <ThemeProvider value={theme}>
        <StatusBar style="light" />
        {fonts
          ? <GameProvider><AppTabs /></GameProvider>
          : <View style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={C.cy} /></View>}
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
