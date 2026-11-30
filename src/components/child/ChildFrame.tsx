/**
 * Fixed 3-zone frame for C2–C8 (report §5.3.1, NFR-09, G3):
 *   top    : [Home 64dp] ............................ [Lock 48dp, muted → ParentGate]
 *   content: large icon area, 1–2 lines, centered
 *   bottom : [speaker 80dp] [primary action, flex, 80dp]
 * The primary slot is ALWAYS present; when not usable it is dimmed, never hidden.
 * No swipe navigation anywhere in Child Mode.
 */
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path, Rect } from 'react-native-svg';
import type { Child } from '@shared/types.ts';
import { childType, colors, radius, space, touch } from '@/theme/tokens';
import { speak } from '@/lib/device';
import { ParentGate } from './ParentGate';

export interface PrimaryAction {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  icon?: 'check' | 'next' | 'play';
}

export function ChildFrame({
  child,
  title,
  showHome = true,
  speakText,
  leftExtra,
  speakerSlot,
  primary,
  children,
}: {
  child: Child;
  title?: string;
  showHome?: boolean;
  speakText?: string | null;
  /** C5 only: [Back] sits left of the speaker. */
  leftExtra?: ReactNode;
  /** C7 only: replaces the speaker in the same 80 dp slot (background sound, report §5.3.1). */
  speakerSlot?: ReactNode;
  primary?: PrimaryAction;
  children: ReactNode;
}) {
  const [gate, setGate] = useState(false);
  const canSpeak = !!speakText && child.sound_level !== 'off';
  return (
    <SafeAreaView style={s.root}>
      <View style={s.top}>
        {showHome ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Về trang chính"
            onPress={() => router.navigate('/(child)')}
            style={s.home}
          >
            <HomeIcon />
          </Pressable>
        ) : (
          <View style={{ width: touch.childMin }} />
        )}
        {title ? (
          <Text
            style={[childType('childButton', child.font_scale as 1 | 2 | 3), s.title]}
            numberOfLines={1}
          >
            {title}
          </Text>
        ) : (
          <View style={{ flex: 1 }} />
        )}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Khoá phụ huynh"
          onPress={() => setGate(true)}
          style={s.lock}
          hitSlop={8}
        >
          <LockGlyph />
        </Pressable>
      </View>

      <View style={s.content}>{children}</View>

      {primary && (
        <View style={s.bottom}>
          {leftExtra}
          {speakerSlot ?? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Nghe"
              accessibilityState={{ disabled: !canSpeak }}
              onPress={() =>
                canSpeak &&
                speak(speakText!, { rate: Number(child.tts_rate), sound: child.sound_level })
              }
              style={[s.speaker, !canSpeak && { opacity: 0.4 }]}
            >
              <SpeakerIcon />
            </Pressable>
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={primary.label}
            accessibilityState={{ disabled: !!primary.disabled }}
            onPress={primary.disabled ? undefined : primary.onPress}
            style={[s.primary, primary.disabled && s.primaryOff]}
          >
            <Text
              style={[
                childType('childButton', child.font_scale as 1 | 2 | 3),
                { color: primary.disabled ? colors.muted : colors.white },
              ]}
            >
              {primary.label}
            </Text>
            <PrimaryIcon
              kind={primary.icon ?? 'check'}
              color={primary.disabled ? colors.muted : colors.white}
            />
          </Pressable>
        </View>
      )}
      <ParentGate visible={gate} onClose={() => setGate(false)} />
    </SafeAreaView>
  );
}

const stroke = { fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

function HomeIcon() {
  return (
    <Svg width={30} height={30} viewBox="0 0 24 24" stroke={colors.ink} strokeWidth={2} {...stroke}>
      <Path d="M3 11l9-7 9 7" />
      <Path d="M5 10v10h14V10" />
    </Svg>
  );
}
function LockGlyph() {
  return (
    <Svg
      width={22}
      height={22}
      viewBox="0 0 24 24"
      stroke={colors.muted}
      strokeWidth={2}
      {...stroke}
    >
      <Rect x={5} y={11} width={14} height={10} rx={2} />
      <Path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </Svg>
  );
}
function SpeakerIcon() {
  return (
    <Svg
      width={34}
      height={34}
      viewBox="0 0 24 24"
      stroke={colors.primary}
      strokeWidth={1.8}
      {...stroke}
    >
      <Path d="M4 9h4l5-4v14l-5-4H4z" />
      <Path d="M16.5 8.5a5 5 0 0 1 0 7" />
      <Path d="M19 6a8.5 8.5 0 0 1 0 12" />
    </Svg>
  );
}
function PrimaryIcon({ kind, color }: { kind: 'check' | 'next' | 'play'; color: string }) {
  const d =
    kind === 'check'
      ? 'M5 12.5l4.5 4.5L19 7.5'
      : kind === 'next'
        ? 'M9 5l7 7-7 7'
        : 'M8 5v14l11-7z';
  return (
    <Svg width={28} height={28} viewBox="0 0 24 24" stroke={color} strokeWidth={2.4} {...stroke}>
      <Path d={d} />
    </Svg>
  );
}

/** Same box as the speaker, for a `speakerSlot`. */
export const speakerBox = {
  width: touch.childPrimary,
  height: touch.childPrimary,
  borderRadius: radius.lg,
  backgroundColor: colors.primarySoft,
  alignItems: 'center' as const,
  justifyContent: 'center' as const,
};

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  top: {
    height: touch.childMin + space.lg,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space.xl,
    gap: space.md,
  },
  title: { flex: 1, textAlign: 'center', color: colors.ink },
  home: {
    width: touch.childMin,
    height: touch.childMin,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lock: {
    width: touch.parentMin,
    height: touch.parentMin,
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.7,
  },
  content: {
    flex: 1,
    paddingHorizontal: space.xl,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.lg,
  },
  bottom: {
    flexDirection: 'row',
    gap: space.md,
    paddingHorizontal: space.xl,
    paddingBottom: space.xl,
    paddingTop: space.sm,
  },
  speaker: speakerBox,
  primary: {
    flex: 1,
    height: touch.childPrimary,
    borderRadius: radius.lg,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.md,
  },
  primaryOff: { backgroundColor: colors.primarySoft },
});
