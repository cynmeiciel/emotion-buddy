// ExportSheet (US-16, FR-62, UC17, 04 §2): pick schedules / tasks / stories (approved only) and/or
// the journal by week, optionally with the AI weekly summary; "File gồm …" says what goes in.
// "Xem trước" opens the system print preview; "Chia sẻ PDF" creates the file and opens the Android
// share sheet. Nothing is sent automatically. Opened from P3 (Thư viện) and P4 (Nhật ký); render it
// only while open — it presents itself on mount and calls onClose when dismissed.
import {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  BottomSheetModal,
  BottomSheetScrollView,
} from '@gorhom/bottom-sheet';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { BackHandler, View } from 'react-native';
import { localDate } from '@shared/dates.ts';
import type { Child, Schedule } from '@shared/types.ts';
import { ScheduleRepository, StoryRepository, TaskRepository } from '@/repositories/content';
import { loadJournal } from '@/lib/pdf/build';
import { previewPdf, sharePdf } from '@/lib/pdf/exporter';
import { contentsLine, renderExport } from '@/lib/pdf/templates';
import { useSession } from '@/stores/session';
import { colors, radius, space } from '@/theme/tokens';
import { Banner, Button, Chips, Segmented, T } from './ui';

export type ExportKind = 'schedule' | 'task' | 'story' | 'journal';

const KINDS: { value: ExportKind; label: string }[] = [
  { value: 'schedule', label: 'Lịch trình' },
  { value: 'task', label: 'Việc' },
  { value: 'story', label: 'Truyện' },
  { value: 'journal', label: 'Nhật ký' },
];

export function ExportSheet({
  child,
  initialKind,
  onClose,
}: {
  child: Child;
  initialKind?: ExportKind;
  onClose: () => void;
}) {
  const ref = useRef<BottomSheetModal>(null);
  const accountId = useSession((s) => s.session?.user.id)!;
  const [kinds, setKinds] = useState<ExportKind[]>(initialKind ? [initialKind] : []);
  const [ids, setIds] = useState<string[]>([]);
  const [weeks, setWeeks] = useState<1 | 2 | 4>(1);
  const [withSummary, setWithSummary] = useState(false);
  const [busy, setBusy] = useState<'preview' | 'share' | null>(null);
  const [msg, setMsg] = useState<{ tone: 'warn' | 'info'; text: string } | null>(null);

  // mounted only while open (fresh state each time); present on mount
  useEffect(() => {
    ref.current?.present();
  }, []);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      ref.current?.dismiss();
      return true;
    });
    return () => sub.remove();
  }, []);

  const has = (k: ExportKind) => kinds.includes(k);
  const schedules = useQuery({
    queryKey: ['export-schedules', child.id],
    enabled: has('schedule'),
    queryFn: async () => {
      const [today, templates] = await Promise.all([
        ScheduleRepository.forDate(child.id, localDate()),
        ScheduleRepository.templates(child.id),
      ]);
      return [...(today ? [today] : []), ...templates] as Schedule[];
    },
  });
  const tasks = useQuery({
    queryKey: ['tasks', child.id, 'approved'],
    enabled: has('task'),
    queryFn: () => TaskRepository.list(child.id, ['approved']),
  });
  const stories = useQuery({
    queryKey: ['stories', child.id, 'approved'],
    enabled: has('story'),
    queryFn: () => StoryRepository.list(child.id, ['approved']),
  });

  const pickedSchedules = has('schedule')
    ? (schedules.data ?? []).filter((x) => ids.includes(x.id))
    : [];
  const pickedTasks = has('task') ? (tasks.data ?? []).filter((x) => ids.includes(x.id)) : [];
  const pickedStories = has('story') ? (stories.data ?? []).filter((x) => ids.includes(x.id)) : [];
  const journalWeeks = has('journal') ? weeks : 0;
  const nothing =
    pickedSchedules.length + pickedTasks.length + pickedStories.length === 0 && journalWeeks === 0;

  const toggle = <T,>(list: T[], v: T) =>
    list.includes(v) ? list.filter((x) => x !== v) : [...list, v];

  const run = async (mode: 'preview' | 'share') => {
    setBusy(mode);
    setMsg(null);
    try {
      const journal = await loadJournal(accountId, child.id, journalWeeks, withSummary);
      const observations = journal.reduce((n, w) => n + w.observations.length, 0);
      if (
        pickedSchedules.length + pickedTasks.length + pickedStories.length === 0 &&
        observations === 0
      ) {
        // UC17 exception: nothing to export → say so, never share an empty file
        setMsg({
          tone: 'warn',
          text: 'Chưa có ghi chép nào trong khoảng này. Chọn thêm tuần hoặc nội dung khác.',
        });
        return;
      }
      const html = renderExport(
        child,
        {
          schedules: pickedSchedules,
          tasks: pickedTasks,
          stories: pickedStories,
          journalWeeks,
          withSummary,
        },
        journal,
      );
      if (mode === 'preview') await previewPdf(html);
      else if ((await sharePdf(html)) === 'no_share_app')
        setMsg({ tone: 'warn', text: 'Máy chưa có ứng dụng nào để nhận file PDF.' });
    } catch {
      setMsg({ tone: 'warn', text: 'Chưa tạo được PDF. Kiểm tra kết nối mạng rồi thử lại.' });
    } finally {
      setBusy(null);
    }
  };

  const itemChips = (
    label: string,
    items: { id: string; title: string }[] | undefined,
    loading: boolean,
    empty: string,
  ) =>
    loading ? (
      <T v="small" color={colors.muted}>
        Đang tải…
      </T>
    ) : items && items.length > 0 ? (
      <Chips
        label={label}
        values={ids}
        onToggle={(id) => setIds((l) => toggle(l, id))}
        options={items.map((x) => ({ value: x.id, label: x.title }))}
      />
    ) : (
      <T v="small" color={colors.muted}>
        {empty}
      </T>
    );

  return (
    <BottomSheetModal
      ref={ref}
      snapPoints={['90%']}
      enableDynamicSizing={false}
      onDismiss={onClose}
      backdropComponent={Backdrop}
      backgroundStyle={{ backgroundColor: colors.bg, borderRadius: radius.lg }}
      handleIndicatorStyle={{ backgroundColor: colors.line, width: 40 }}
      style={{ shadowColor: colors.ink, shadowOpacity: 0.12, shadowRadius: 12, elevation: 8 }}
    >
      <BottomSheetScrollView contentContainerStyle={{ padding: space.lg, gap: space.lg }}>
        <T v="h1">Xuất PDF · {child.nickname}</T>
        <Chips
          label="Nội dung"
          values={kinds}
          onToggle={(k) => setKinds((l) => toggle(l, k))}
          options={KINDS}
        />
        {has('schedule') &&
          itemChips(
            'Lịch trình',
            schedules.data?.map((s) => ({
              id: s.id,
              title: s.is_template ? s.title : `${s.title} (hôm nay)`,
            })),
            schedules.isLoading,
            'Chưa có lịch hôm nay hay lịch mẫu.',
          )}
        {has('task') &&
          itemChips('Việc đã duyệt', tasks.data, tasks.isLoading, 'Chưa có việc nào đã duyệt.')}
        {has('story') &&
          itemChips(
            'Truyện đã duyệt',
            stories.data,
            stories.isLoading,
            'Chưa có truyện nào đã duyệt.',
          )}
        {has('journal') && (
          <View style={{ gap: space.md }}>
            <Segmented
              label="Nhật ký"
              value={weeks}
              onChange={setWeeks}
              options={[
                { value: 1, label: 'Tuần này' },
                { value: 2, label: '2 tuần' },
                { value: 4, label: '4 tuần' },
              ]}
            />
            <Chips
              label="Tóm tắt AI (không bắt buộc)"
              values={withSummary ? ['yes'] : []}
              onToggle={() => setWithSummary(!withSummary)}
              options={[{ value: 'yes', label: 'Kèm tóm tắt AI của tuần' }]}
            />
          </View>
        )}

        <View
          style={{
            gap: space.xs,
            borderTopWidth: 1,
            borderTopColor: colors.line,
            paddingTop: space.md,
          }}
        >
          <T>
            {contentsLine({
              schedules: pickedSchedules.length,
              tasks: pickedTasks.length,
              stories: pickedStories.length,
              journalWeeks,
              withSummary: journalWeeks > 0 && withSummary,
            })}
          </T>
          <T v="small" color={colors.muted}>
            File chỉ ghi biệt danh của bé. Hãy xem trước để kiểm tra nội dung trước khi gửi.
          </T>
        </View>
        {msg && <Banner tone={msg.tone}>{msg.text}</Banner>}
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <Button
            label="Xem trước"
            variant="secondary"
            onPress={() => void run('preview')}
            loading={busy === 'preview'}
            disabled={nothing || !!busy}
            style={{ flex: 1 }}
          />
          <Button
            label="Chia sẻ PDF"
            onPress={() => void run('share')}
            loading={busy === 'share'}
            disabled={nothing || !!busy}
            style={{ flex: 1 }}
          />
        </View>
      </BottomSheetScrollView>
    </BottomSheetModal>
  );
}

function Backdrop(props: BottomSheetBackdropProps) {
  return <BottomSheetBackdrop {...props} disappearsOnIndex={-1} appearsOnIndex={0} />;
}
