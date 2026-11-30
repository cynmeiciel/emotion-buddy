// P11 — Tuần (US-11, FR-31, FR-52, UC12). Week switcher (‹ 23/11 – 29/11 ›, next disabled on the
// current week) · stats strip · bar charts by day and by slot · "AI tóm tắt tuần" (needs ≥ 3
// observations; same data → cached copy, no quota) · SummaryCard. Opening the screen never calls AI.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, View } from 'react-native';
import { addDays, weekStartOf } from '@shared/dates.ts';
import { AiService } from '@/repositories/ai';
import { WeekRepository } from '@/repositories/week';
import { OfflineStore } from '@/lib/db/offlineStore';
import { errorText } from '@/lib/errors';
import {
  canGoNext,
  dayBars,
  observationCount,
  slotBars,
  summaryBlocker,
  weekRangeLabel,
} from '@/lib/week';
import { useChildren } from '@/hooks/useChildren';
import { useSession } from '@/stores/session';
import { ChildSwitcher } from '@/components/ChildSwitcher';
import { FeedbackLink } from '@/components/review';
import { Banner, Button, Screen, T } from '@/components/ui';
import { SummaryCard } from '@/components/week/SummaryCard';
import { WeekBarChart } from '@/components/week/WeekCharts';
import { colors, radius, space, touch } from '@/theme/tokens';

export default function Week() {
  const { children, selected } = useChildren();
  const accountId = useSession((s) => s.session?.user.id)!;
  const cid = selected?.id;
  const [weekStart, setWeekStart] = useState(() => weekStartOf());
  const [unsynced, setUnsynced] = useState(0);
  const [err, setErr] = useState<string | null>(null);
  const [fresh, setFresh] = useState<{ cached: boolean; remaining: number | null } | null>(null);
  const qc = useQueryClient();

  const stats = useQuery({
    queryKey: ['week-stats', cid, weekStart],
    queryFn: () => WeekRepository.stats(cid!, weekStart),
    enabled: !!cid,
  });
  const obs = useQuery({
    queryKey: ['week-observations', cid, weekStart],
    queryFn: () => WeekRepository.observations(cid!, weekStart),
    enabled: !!cid,
  });
  const saved = useQuery({
    queryKey: ['week-summary', cid, weekStart],
    queryFn: () => WeekRepository.savedSummary(cid!, weekStart),
    enabled: !!cid,
  });

  useFocusEffect(
    useCallback(() => {
      if (!cid) return;
      // observations still in the outbox are not in the server stats yet
      void new OfflineStore(accountId)
        .pending()
        .then((p) =>
          setUnsynced(p.filter((a) => a.type === 'observation' && a.child_id === cid).length),
        );
    }, [accountId, cid]),
  );

  const summarize = useMutation({
    mutationFn: () => AiService.summarizeWeek({ child_id: cid!, week_start: weekStart }),
    onSuccess: (r) => {
      setErr(null);
      setFresh({ cached: r.cached, remaining: r.remaining });
      qc.setQueryData(['week-summary', cid, weekStart], r.summary);
    },
    onError: (e) => setErr(errorText(e)),
  });

  const changeWeek = (days: number) => {
    setWeekStart((w) => addDays(w, days));
    setErr(null);
    setFresh(null);
  };

  const count = stats.data ? observationCount(stats.data) : 0;
  const blocker = stats.data ? summaryBlocker(count) : null;
  const summary = saved.data;
  const obsById = new Map((obs.data ?? []).map((o) => [o.id, o]));
  const label = !fresh
    ? 'AI soạn · bản đã lưu của tuần này'
    : fresh.cached
      ? 'AI soạn · dữ liệu tuần chưa đổi, dùng lại bản đã lưu (không tính lượt)'
      : 'AI soạn';

  return (
    <Screen title="Tuần">
      <ChildSwitcher items={children} selectedId={cid ?? null} />

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <ArrowButton label="Tuần trước" glyph="‹" onPress={() => changeWeek(-7)} />
        <T v="h2" style={{ flex: 1, textAlign: 'center' }}>
          {weekRangeLabel(weekStart)}
        </T>
        <ArrowButton
          label="Tuần sau"
          glyph="›"
          onPress={() => changeWeek(7)}
          disabled={!canGoNext(weekStart)}
        />
      </View>

      {stats.isError && <Banner tone="warn">{errorText(stats.error)}</Banner>}
      {unsynced > 0 && (
        <Banner tone="info">
          {unsynced} ghi chép chưa đồng bộ nên chưa được tính. Kết nối mạng để cập nhật.
        </Banner>
      )}

      {stats.data ? (
        <>
          <View style={strip}>
            <Stat value={`${stats.data.schedules_completed_days}/7`} label="ngày xong lịch" />
            <View style={divider} />
            <Stat value={String(stats.data.tasks_completed)} label="lần xong việc" />
            <View style={divider} />
            <Stat value={String(stats.data.story_reads)} label="lượt đọc truyện" />
          </View>
          <WeekBarChart title={`Ghi chép theo ngày · ${count}`} bars={dayBars(stats.data)} />
          <WeekBarChart title="Ghi chép theo khung giờ" bars={slotBars(stats.data)} />
        </>
      ) : (
        !stats.isError && <T color={colors.muted}>Đang tải…</T>
      )}

      <View style={{ gap: space.sm, paddingTop: space.md }}>
        {summarize.isPending && <Banner tone="info">AI đang tóm tắt, khoảng 10–20 giây…</Banner>}
        {err && <Banner tone="warn">{err}</Banner>}
        <Button
          label={summary ? 'Tóm tắt lại' : 'AI tóm tắt tuần'}
          variant={summary ? 'secondary' : 'primary'}
          onPress={() => summarize.mutate()}
          loading={summarize.isPending}
          disabled={!cid || !stats.data || !!blocker}
        />
        {blocker && (
          <T v="small" color={colors.muted}>
            {blocker}
          </T>
        )}
        {fresh?.remaining != null && (
          <T v="small" color={colors.muted}>
            Còn {fresh.remaining} lượt AI hôm nay.
          </T>
        )}
      </View>

      {summary && (
        <>
          <SummaryCard summary={summary} observations={obsById} label={label} />
          <FeedbackLink
            onSend={(reason) =>
              AiService.feedback({
                parent_id: accountId,
                target_type: 'weekly_summary',
                target_id: summary.id,
                reason,
              })
            }
          />
        </>
      )}
    </Screen>
  );
}

function ArrowButton({
  label,
  glyph,
  onPress,
  disabled,
}: {
  label: string;
  glyph: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      onPress={disabled ? undefined : onPress}
      style={{
        width: touch.parentMin,
        height: touch.parentMin,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.line,
        backgroundColor: colors.surface,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: disabled ? 0.4 : 1,
      }}
    >
      <T v="h1">{glyph}</T>
    </Pressable>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', gap: space.xs }}>
      <T v="h1">{value}</T>
      <T v="label" color={colors.muted} style={{ textAlign: 'center' }}>
        {label}
      </T>
    </View>
  );
}

// one strip divided into columns, not cards inside cards (04 §5)
const strip = {
  flexDirection: 'row' as const,
  backgroundColor: colors.surface,
  borderRadius: radius.md,
  borderWidth: 1,
  borderColor: colors.line,
  paddingVertical: space.md,
};
const divider = { width: 1, backgroundColor: colors.line };
