// C1 — Trang chính (US-06). Equal tiles, none highlighted by default; greeting has its own speaker.
// No Home button and no bottom zone on this screen (report §5.3.1 exception).
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path, Rect } from 'react-native-svg';
import { useChildContent } from '@/hooks/useChildContent';
import { FEATURES } from '@/config/features';
import { speak } from '@/lib/device';
import { AppIcon } from '@/components/AppIcon';
import { Bear } from '@/components/child/Bear';
import { ParentGate } from '@/components/child/ParentGate';
import { childType, colors, radius, space, touch } from '@/theme/tokens';

export default function ChildHome() {
  const { content } = useChildContent();
  const [gate, setGate] = useState(false);
  if (!content) return <SafeAreaView style={s.root} />;
  const { child } = content;
  const scale = child.font_scale as 1 | 2 | 3;
  const P = child.pronoun.charAt(0).toUpperCase() + child.pronoun.slice(1);
  const greeting = `Chào ${child.pronoun}! Hôm nay mình làm gì nhỉ?`;

  const tiles = [
    {
      key: 'today',
      label: 'Hôm nay',
      icon: 'clock',
      href: '/(child)/schedule',
      show: FEATURES.schedule,
    },
    {
      key: 'stories',
      label: 'Truyện',
      icon: 'book',
      href: '/(child)/stories',
      show: FEATURES.stories && content.stories.length > 0,
    },
    {
      key: 'checkin',
      label: `${P} thấy thế nào`,
      icon: 'happy',
      href: '/(child)/checkin',
      show: FEATURES.checkin && child.checkin_enabled,
    },
    { key: 'calm', label: 'Bình tĩnh', icon: 'calm', href: '/(child)/calm', show: FEATURES.calm },
    { key: 'game', label: 'Trò chơi', icon: 'play', href: '/(child)/game', show: FEATURES.game },
  ].filter((t) => t.show);

  return (
    <SafeAreaView style={s.root}>
      <View style={s.top}>
        <View style={{ flex: 1 }} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Khoá phụ huynh"
          onPress={() => setGate(true)}
          style={s.lock}
          hitSlop={8}
        >
          <Svg
            width={22}
            height={22}
            viewBox="0 0 24 24"
            fill="none"
            stroke={colors.muted}
            strokeWidth={2}
            strokeLinecap="round"
          >
            <Rect x={5} y={11} width={14} height={10} rx={2} />
            <Path d="M8 11V8a4 4 0 0 1 8 0v3" />
          </Svg>
        </Pressable>
      </View>
      <View style={{ alignItems: 'center', gap: space.lg, paddingHorizontal: space.xl }}>
        <Bear size={120} pose="hello" motion={child.motion_level} />
        <View style={s.bubble}>
          <Text style={[childType('childBody', scale), { color: colors.ink, flex: 1 }]}>
            {greeting}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Nghe lời chào"
            disabled={child.sound_level === 'off'}
            onPress={() =>
              speak(greeting, { rate: Number(child.tts_rate), sound: child.sound_level })
            }
            style={[s.speaker, child.sound_level === 'off' && { opacity: 0.4 }]}
          >
            <Svg
              width={30}
              height={30}
              viewBox="0 0 24 24"
              fill="none"
              stroke={colors.primary}
              strokeWidth={1.8}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <Path d="M4 9h4l5-4v14l-5-4H4z" />
              <Path d="M16.5 8.5a5 5 0 0 1 0 7" />
            </Svg>
          </Pressable>
        </View>
      </View>
      <View style={s.grid}>
        {tiles.map((t) => (
          <Pressable
            key={t.key}
            accessibilityRole="button"
            accessibilityLabel={t.label}
            onPress={() => router.push(t.href as never)}
            style={s.tile}
          >
            <AppIcon iconKey={t.icon} size={72} framed={false} />
            <Text
              style={[childType('childLabel', scale), { color: colors.ink, textAlign: 'center' }]}
            >
              {t.label}
            </Text>
          </Pressable>
        ))}
      </View>
      <ParentGate visible={gate} onClose={() => setGate(false)} />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  top: {
    height: touch.childMin + space.lg,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space.xl,
  },
  lock: {
    width: touch.parentMin,
    height: touch.parentMin,
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.7,
  },
  bubble: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.line,
    borderRadius: radius.lg,
    paddingVertical: space.sm,
    paddingLeft: space.xl,
    paddingRight: space.sm,
    alignSelf: 'stretch',
  },
  speaker: {
    width: touch.childMin,
    height: touch.childMin,
    borderRadius: 16,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.lg,
    padding: space.xl,
    justifyContent: 'center',
  },
  tile: {
    width: '46%',
    height: 168,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
  },
});
