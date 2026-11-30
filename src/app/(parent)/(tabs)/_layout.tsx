// Parent Mode: 4 tabs (report §5.1)
import { Tabs } from 'expo-router/js-tabs';
import Svg, { Path } from 'react-native-svg';
import { colors, fonts } from '@/theme/tokens';

const ICONS: Record<string, string> = {
  index: 'M3 11l9-7 9 7M5 10v10h14V10',
  library: 'M4 5h6v14H4zM14 5h6v14h-6z',
  journal: 'M6 3h10l3 3v15H6zM9 9h7M9 13h7M9 17h4',
  settings:
    'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12h2M3 12h2M12 3v2M12 19v2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4',
};

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.line, height: 64 },
        tabBarLabelStyle: { fontFamily: fonts.medium, fontSize: 13 },
        tabBarIcon: ({ color }) => (
          <Svg
            width={24}
            height={24}
            viewBox="0 0 24 24"
            fill="none"
            stroke={color}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <Path d={ICONS[route.name] ?? ICONS.index!} />
          </Svg>
        ),
      })}
    >
      <Tabs.Screen name="index" options={{ title: 'Hôm nay' }} />
      <Tabs.Screen name="library" options={{ title: 'Thư viện' }} />
      <Tabs.Screen name="journal" options={{ title: 'Nhật ký' }} />
      <Tabs.Screen name="settings" options={{ title: 'Cài đặt' }} />
    </Tabs>
  );
}
