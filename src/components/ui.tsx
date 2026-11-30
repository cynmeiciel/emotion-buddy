/**
 * Parent-mode primitives. Touch targets ≥ 48 dp (A1). Selected = soft fill + 2 dp border (04 §5.1).
 */
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path, Rect } from 'react-native-svg';
import { colors, radius, selected, space, touch, type } from '@/theme/tokens';

export function T({
  v = 'body',
  color = colors.ink,
  children,
  style,
  numberOfLines,
}: {
  v?: keyof typeof type;
  color?: string;
  children: ReactNode;
  style?: object;
  numberOfLines?: number;
}) {
  return (
    <Text style={[type[v], { color }, style]} numberOfLines={numberOfLines}>
      {children}
    </Text>
  );
}

export function Screen({
  title,
  back = true,
  right,
  children,
  scroll = true,
}: {
  title: string;
  back?: boolean;
  right?: ReactNode;
  children: ReactNode;
  scroll?: boolean;
}) {
  const Body = scroll ? ScrollView : View;
  return (
    <SafeAreaView style={s.screen} edges={['top', 'left', 'right']}>
      <View style={s.header}>
        {back && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Quay lại"
            onPress={() => router.back()}
            style={s.back}
            hitSlop={8}
          >
            <Svg
              width={22}
              height={22}
              viewBox="0 0 24 24"
              fill="none"
              stroke={colors.ink}
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <Path d="M15 5l-7 7 7 7" />
            </Svg>
          </Pressable>
        )}
        <T v="h1" style={{ flex: 1 }} numberOfLines={1}>
          {title}
        </T>
        {right}
      </View>
      <Body style={{ flex: 1 }} contentContainerStyle={scroll ? s.body : undefined}>
        {scroll ? children : <View style={[s.body, { flex: 1 }]}>{children}</View>}
      </Body>
    </SafeAreaView>
  );
}

export function LockIcon({ color }: { color: string }) {
  return (
    <Svg
      width={18}
      height={18}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Rect x={5} y={11} width={14} height={10} rx={2} />
      <Path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </Svg>
  );
}

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost';

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled,
  loading,
  locked,
  style,
}: {
  label: string;
  onPress: () => void;
  variant?: Variant;
  disabled?: boolean;
  loading?: boolean;
  /** Disabled "Duyệt": lock icon + muted (04 §3.3). */
  locked?: boolean;
  style?: ViewStyle;
}) {
  const off = disabled || loading || locked;
  const bg =
    off && variant === 'primary'
      ? colors.primarySoft
      : {
          primary: colors.primary,
          secondary: colors.surface,
          danger: colors.danger,
          ghost: 'transparent',
        }[variant];
  const fg =
    off && variant === 'primary'
      ? colors.muted
      : {
          primary: colors.white,
          secondary: colors.ink,
          danger: colors.white,
          ghost: colors.primary,
        }[variant];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!off }}
      onPress={off ? undefined : onPress}
      style={[s.btn, { backgroundColor: bg }, variant === 'secondary' && s.btnBorder, style]}
    >
      {loading ? <ActivityIndicator color={fg} /> : locked ? <LockIcon color={fg} /> : null}
      <T v="h2" color={fg} numberOfLines={1}>
        {label}
      </T>
    </Pressable>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function Field({
  label,
  hint,
  ...props
}: TextInputProps & { label: string; hint?: string }) {
  return (
    <View style={{ gap: space.xs }}>
      <T v="small" color={colors.muted}>
        {label}
      </T>
      <TextInput
        placeholderTextColor={colors.muted}
        style={s.input}
        accessibilityLabel={label}
        {...props}
      />
      {hint ? (
        <T v="label" color={colors.muted}>
          {hint}
        </T>
      ) : null}
    </View>
  );
}

export function Segmented<V extends string | number>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: V; label: string }[];
  value: V;
  onChange: (v: V) => void;
  label: string;
}) {
  return (
    <View style={{ gap: space.xs }}>
      <T v="small" color={colors.muted}>
        {label}
      </T>
      <View style={{ flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' }}>
        {options.map((o) => {
          const on = o.value === value;
          return (
            <Pressable
              key={String(o.value)}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              onPress={() => onChange(o.value)}
              style={[s.option, on && selected]}
            >
              <T v="small" style={on ? { fontFamily: type.h2.fontFamily } : undefined}>
                {o.label}
              </T>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** Multi-select chips: selected token + ✓ (04 §5.1 "chọn nhiều ... thêm dấu ✓"). */
export function Chips<V extends string>({
  options,
  values,
  onToggle,
  label,
}: {
  options: { value: V; label: string }[];
  values: readonly V[];
  onToggle: (v: V) => void;
  label: string;
}) {
  return (
    <View style={{ gap: space.xs }}>
      <T v="small" color={colors.muted}>
        {label}
      </T>
      <View style={{ flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' }}>
        {options.map((o) => {
          const on = values.includes(o.value);
          return (
            <Pressable
              key={o.value}
              accessibilityRole="checkbox"
              accessibilityLabel={o.label}
              accessibilityState={{ checked: on }}
              onPress={() => onToggle(o.value)}
              style={[s.option, on && selected]}
            >
              <T v="small" style={on ? { fontFamily: type.h2.fontFamily } : undefined}>
                {on ? `✓ ${o.label}` : o.label}
              </T>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function Banner({ tone, children }: { tone: 'warn' | 'info'; children: ReactNode }) {
  return (
    <View style={[s.banner, { backgroundColor: tone === 'warn' ? colors.warnBg : colors.infoBg }]}>
      <T v="small" color={tone === 'warn' ? colors.warnText : colors.infoText}>
        {children}
      </T>
    </View>
  );
}

export function Empty({ text, action }: { text: string; action?: ReactNode }) {
  return (
    <View style={{ padding: space.xl, alignItems: 'center', gap: space.md }}>
      <T color={colors.muted} style={{ textAlign: 'center' }}>
        {text}
      </T>
      {action}
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.lg,
    minHeight: 56,
  },
  back: {
    width: touch.parentMin,
    height: touch.parentMin,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: -12,
  },
  body: { padding: space.lg, gap: space.lg, paddingBottom: space.xxl },
  btn: {
    minHeight: touch.parentMin,
    borderRadius: radius.md,
    paddingHorizontal: space.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
  },
  btnBorder: { borderWidth: 1, borderColor: colors.line },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    padding: space.lg,
    gap: space.md,
  },
  input: {
    minHeight: touch.parentMin,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.sm,
    paddingHorizontal: space.md,
    backgroundColor: colors.surface,
    ...type.body,
    color: colors.ink,
  },
  option: {
    minHeight: touch.parentMin,
    paddingHorizontal: space.lg,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  banner: { borderRadius: radius.md, padding: space.md },
});

/** Same look as Field's input, for inputs that must be another component (bottom sheet). */
export const inputStyle = s.input;
