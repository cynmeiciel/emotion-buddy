// C6 — Con thấy thế nào (US-12, FR-32, FR-33, UC14). Up to 9 tiles from the parent's choice:
// emotions on their emo* color, body sensations on white, "Không biết" with a dashed border. Tap
// selects (selected token); Xong records ONE check-in through the outbox (no network) and the bear
// answers neutrally — never judges a feeling as good or bad.
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Child, FontScale } from '@shared/types.ts';
import type { OfflineStore } from '@/lib/db/offlineStore';
import { useChildContent } from '@/hooks/useChildContent';
import { uuid } from '@/lib/device';
import { checkinTiles, type Feeling } from '@/lib/feelings';
import { FEATURES } from '@/config/features';
import { AppIcon } from '@/components/AppIcon';
import { Bear } from '@/components/child/Bear';
import { ChildFrame } from '@/components/child/ChildFrame';
import { childType, colors, radius, space, touch } from '@/theme/tokens';

const TILE_BG: Partial<Record<string, string>> = {
  happy: colors.emoHappy,
  sad: colors.emoSad,
  angry: colors.emoAngry,
  scared: colors.emoScared,
};

export default function Checkin() {
  const { content, store, loading } = useChildContent();
  const child = content?.child;
  const enabled = FEATURES.checkin && !!child?.checkin_enabled;
  const tiles = child ? checkinTiles(child.checkin_options) : [];

  useEffect(() => {
    // the parent turned check-in off (or left no option) since this tile was shown
    if (!loading && child && (!enabled || tiles.length === 0)) router.back();
  }, [loading, child, enabled, tiles.length]);

  if (!child || !store || !enabled || tiles.length === 0) return null;
  return <CheckinGrid child={child} store={store} tiles={tiles} />;
}

function CheckinGrid({
  child,
  store,
  tiles,
}: {
  child: Child;
  store: OfflineStore;
  tiles: Feeling[];
}) {
  const scale = child.font_scale as FontScale;
  const [pick, setPick] = useState<Feeling | null>(null);
  const [sent, setSent] = useState(false);
  const thanks = `Cảm ơn ${child.pronoun} đã cho gấu biết.`;

  const send = async () => {
    if (!pick) return;
    await store.enqueueCheckin({
      id: uuid(),
      child_id: child.id,
      kind: pick.kind,
      value: pick.key,
      created_at: new Date().toISOString(),
    });
    setSent(true);
  };

  if (sent)
    return (
      <ChildFrame
        child={child}
        speakText={thanks}
        primary={{ label: 'Xong', onPress: () => router.navigate('/(child)') }}
      >
        <Bear size={160} />
        <Text style={[childType('childTitle', scale), s.center]}>{thanks}</Text>
      </ChildFrame>
    );

  return (
    <ChildFrame
      child={child}
      title={`${cap(child.pronoun)} thấy thế nào?`}
      speakText={pick ? pick.label : `${cap(child.pronoun)} thấy thế nào? Chọn một hình.`}
      primary={{ label: 'Xong', disabled: !pick, onPress: () => void send() }}
    >
      <Text style={[childType('childBody', scale), { color: colors.muted }]}>Chọn một hình</Text>
      <View style={s.grid} accessibilityRole="radiogroup">
        {tiles.map((f) => {
          const on = pick?.key === f.key;
          return (
            <Pressable
              key={f.key}
              accessibilityRole="radio"
              accessibilityLabel={f.label}
              accessibilityState={{ selected: on }}
              onPress={() => setPick(f)}
              style={[
                s.tile,
                { backgroundColor: TILE_BG[f.key] ?? colors.surface },
                f.kind === 'unknown' && s.dashed,
                // chosen: 3 dp primary border + bold label (as C4 covers); emotion tiles keep their
                // color, which carries meaning, so the soft fill of the selected token is not used
                on && s.chosen,
              ]}
            >
              <AppIcon iconKey={f.key} size={56} framed={false} />
              <Text
                numberOfLines={1}
                style={[
                  childType('childLabel', scale),
                  { color: colors.ink, fontWeight: on ? '600' : '400' },
                ]}
              >
                {f.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </ChildFrame>
  );
}

const cap = (p: string) => p.charAt(0).toUpperCase() + p.slice(1);

const s = StyleSheet.create({
  center: { color: colors.ink, textAlign: 'center' },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: space.sm,
    alignSelf: 'stretch',
  },
  tile: {
    width: '31%',
    minHeight: touch.childPrimary + space.xl,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.xs,
    padding: space.xs,
  },
  dashed: { borderStyle: 'dashed', borderColor: colors.muted },
  chosen: { borderColor: colors.primary, borderWidth: 3, borderStyle: 'solid' },
});
