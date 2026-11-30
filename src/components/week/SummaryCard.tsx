// SummaryCard (04 §6, FR-52, report §4.6.3.2): description, patterns (tap → the observations they
// rest on), suggestions (open the linked task/story). Always says it is for reference only and never
// diagnoses. Shown to the parent only — never in Child Mode.
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import type { Observation, WeeklySummary } from '@shared/types.ts';
import { AiLabel } from '@/components/review';
import { Card, T } from '@/components/ui';
import { colors, space } from '@/theme/tokens';

const time = (iso: string) =>
  new Date(iso).toLocaleString('vi-VN', {
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Ho_Chi_Minh',
  });

export function SummaryCard({
  summary,
  observations,
  label,
}: {
  summary: WeeklySummary;
  observations: Map<string, Observation>;
  label: string;
}) {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <Card style={{ gap: space.md }}>
      <AiLabel text={label} />
      <T>{summary.description}</T>

      {summary.flags.map((f, k) => (
        <T key={k} v="small" color={colors.warnText}>
          ⚠ {f.message}
        </T>
      ))}

      {summary.patterns.length > 0 && (
        <View style={{ gap: space.sm }}>
          <T v="h2">Điều lặp lại trong tuần</T>
          {summary.patterns.map((p, i) => (
            <View key={i} style={accent}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: open === i }}
                onPress={() => setOpen(open === i ? null : i)}
                style={{ minHeight: 48, justifyContent: 'center' }}
              >
                <T>{p.text}</T>
                <T v="small" color={colors.primary}>
                  {open === i ? 'Ẩn ghi chép' : `Xem ${p.evidence_ids.length} ghi chép`}
                </T>
              </Pressable>
              {open === i &&
                p.evidence_ids.map((id) => {
                  const o = observations.get(id);
                  return (
                    <T key={id} v="small" color={colors.muted}>
                      • {o ? `${time(o.occurred_at)} — ${o.what}` : 'Ghi chép đã bị xoá'}
                    </T>
                  );
                })}
            </View>
          ))}
        </View>
      )}

      <View style={{ gap: space.sm }}>
        <T v="h2">Gợi ý</T>
        {summary.suggestions.map((s, i) => {
          const target =
            s.ref_id && s.kind !== 'calm'
              ? ({
                  pathname: s.kind === 'task' ? '/(parent)/task/[id]' : '/(parent)/story/[id]',
                  params: { id: s.ref_id },
                } as const)
              : null;
          return target ? (
            <Pressable
              key={i}
              accessibilityRole="link"
              onPress={() => router.push(target)}
              style={{ minHeight: 48, justifyContent: 'center' }}
            >
              <T>• {s.text}</T>
              <T v="small" color={colors.primary}>
                Mở {s.kind === 'task' ? 'việc' : 'truyện'} liên quan
              </T>
            </Pressable>
          ) : (
            <T key={i}>• {s.text}</T>
          );
        })}
      </View>

      <T v="small" color={colors.muted}>
        Bản tóm tắt chỉ mang tính tham khảo, không phải đánh giá chuyên môn. Hãy trao đổi với chuyên
        viên khi bạn cần.
      </T>
    </Card>
  );
}

// emphasis inside a card: 3 dp left rule instead of a nested box (04 §5)
const accent = {
  borderLeftWidth: 3,
  borderLeftColor: colors.primary,
  paddingLeft: space.md,
  gap: space.xs,
};
