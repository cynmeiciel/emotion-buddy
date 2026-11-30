// C4 — Truyện của con (US-09, FR-22). Grid of approved story covers (page-1 icon + title).
// Stories with a reminder today come first with a stronger border (also the fallback when
// notifications are not allowed, T-20). Tap a cover to select it, then "Đọc" — the primary slot
// stays in place (G3) and the speaker reads the selected title. Data: SQLite only.
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { useChildContent } from '@/hooks/useChildContent';
import { AppIcon } from '@/components/AppIcon';
import { ChildFrame } from '@/components/child/ChildFrame';
import { Bear } from '@/components/child/Bear';
import { childType, colors, radius, selected, space } from '@/theme/tokens';

export default function ChildStories() {
  const { content } = useChildContent();
  const [pick, setPick] = useState<string | null>(null);
  if (!content) return null;
  const { child } = content;
  const scale = child.font_scale as 1 | 2 | 3;
  const stories = [...content.stories].sort(
    (a, b) => Number(b.reminder_today) - Number(a.reminder_today) || a.title.localeCompare(b.title),
  );
  const chosen = stories.find((s) => s.id === pick) ?? null;

  return (
    <ChildFrame
      child={child}
      title="Truyện"
      speakText={chosen?.title ?? null}
      primary={{
        label: 'Đọc',
        icon: 'play',
        disabled: !chosen,
        onPress: () =>
          chosen && router.push({ pathname: '/(child)/story/[id]', params: { id: chosen.id } }),
      }}
    >
      {stories.length === 0 ? (
        <>
          <Bear size={140} />
          <Text style={[childType('childBody', scale), { color: colors.ink, textAlign: 'center' }]}>
            Chưa có truyện, {child.pronoun} hỏi bố mẹ nhé.
          </Text>
        </>
      ) : (
        <ScrollView style={{ alignSelf: 'stretch' }} contentContainerStyle={s.grid}>
          {stories.map((st) => {
            const on = st.id === pick;
            return (
              <Pressable
                key={st.id}
                accessibilityRole="button"
                accessibilityLabel={st.title}
                accessibilityState={{ selected: on }}
                onPress={() => setPick(st.id)}
                style={[s.cover, st.reminder_today && s.today, on && selected]}
              >
                <AppIcon iconKey={st.pages[0]?.icon_key ?? 'book'} size={88} framed={false} />
                <Text
                  numberOfLines={2}
                  style={[
                    childType('childLabel', scale),
                    { color: colors.ink, textAlign: 'center' },
                  ]}
                >
                  {st.title}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      )}
    </ChildFrame>
  );
}

const s = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.lg,
    justifyContent: 'center',
    paddingVertical: space.md,
  },
  cover: {
    width: '46%',
    minHeight: 180,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    padding: space.md,
    gap: space.sm,
  },
  // reminder today: stronger outline, no color fill (fill is reserved for "selected")
  today: { borderColor: colors.primary, borderWidth: 3 },
});
