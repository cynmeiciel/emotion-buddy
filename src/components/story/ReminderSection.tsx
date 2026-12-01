// P9 "Nhắc đọc trước tình huống" (FR-22, report §4.7.3). Day + time of the situation, remind
// 15/30/60 min before. The row is stored on the server (so C4 pins the story that day, even without
// notification permission); the local notification is scheduled only on THIS device.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { View } from 'react-native';
import { REMIND_BEFORE_MIN } from '@shared/constants.ts';
import type { Story } from '@shared/types.ts';
import { StoryRepository } from '@/repositories/content';
import { deviceId } from '@/lib/device';
import { errorText } from '@/lib/errors';
import * as Reminders from '@/lib/reminders';
import { eventAtFrom, formatEventAt, parseTime, reminderDays, reminderFireAt } from '@/lib/stories';
import { syncNow } from '@/lib/sync/syncEngine';
import { Banner, Button, Field, Segmented, T } from '@/components/ui';
import { colors, space } from '@/theme/tokens';

type Before = (typeof REMIND_BEFORE_MIN)[number];

export function ReminderSection({ story, accountId }: { story: Story; accountId: string }) {
  const qc = useQueryClient();
  const days = reminderDays();
  const [day, setDay] = useState(days[0]!.value);
  const [time, setTime] = useState('');
  const [before, setBefore] = useState<Before>(15);
  const [msg, setMsg] = useState<{ tone: 'info' | 'warn'; text: string } | null>(null);

  const list = useQuery({
    queryKey: ['reminders', story.id],
    queryFn: () => StoryRepository.reminders(story.id),
  });
  const myDevice = useQuery({ queryKey: ['device-id'], queryFn: deviceId, staleTime: Infinity });

  const add = useMutation({
    mutationFn: async () => {
      const hhmm = parseTime(time);
      if (!hhmm) throw new Error('time');
      const eventAt = eventAtFrom(day, hhmm);
      if (reminderFireAt(eventAt, before).getTime() <= Date.now()) throw new Error('past');
      const id = await StoryRepository.setReminder(story.id, eventAt, before, await deviceId());
      const r = await Reminders.schedule(accountId, {
        reminderId: id,
        storyTitle: story.title,
        eventAt,
        remindBeforeMin: before,
      });
      return { r, eventAt };
    },
    onSuccess: async ({ r, eventAt }) => {
      setTime('');
      setMsg(
        r === 'scheduled'
          ? { tone: 'info', text: `Đã đặt nhắc cho tình huống lúc ${formatEventAt(eventAt)}.` }
          : {
              tone: 'warn',
              text: `${
                r === 'unavailable' ? 'Máy này chưa đặt được thông báo' : 'Chưa có quyền thông báo'
              } nên máy sẽ không nhắc. Vào ngày đó truyện vẫn được đưa lên đầu trong chế độ trẻ.`,
            },
      );
      await qc.invalidateQueries({ queryKey: ['reminders', story.id] });
      void syncNow(accountId); // reminder_today is part of the child snapshot
    },
    onError: (e) =>
      setMsg({
        tone: 'warn',
        text:
          e instanceof Error && e.message === 'time'
            ? 'Nhập giờ theo dạng 07:30'
            : e instanceof Error && e.message === 'past'
              ? 'Giờ nhắc đã qua. Chọn giờ muộn hơn hoặc nhắc sớm hơn.'
              : errorText(e),
      }),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      await StoryRepository.deleteReminder(id);
      await Reminders.cancel(accountId, id);
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['reminders', story.id] });
      void syncNow(accountId);
    },
    onError: (e) => setMsg({ tone: 'warn', text: errorText(e) }),
  });

  return (
    <View
      style={{
        gap: space.md,
        borderTopWidth: 1,
        borderTopColor: colors.line,
        paddingTop: space.md,
      }}
    >
      <T v="h2">Nhắc đọc trước tình huống</T>
      {(list.data ?? []).map((r) => (
        <View key={r.id} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <T v="small" style={{ flex: 1 }}>
            Tình huống lúc {formatEventAt(new Date(r.event_at))} · nhắc trước {r.remind_before_min}{' '}
            phút{myDevice.data && r.device_id !== myDevice.data ? ' (đặt trên máy khác)' : ''}
          </T>
          <Button
            label="Xoá"
            variant="ghost"
            onPress={() => remove.mutate(r.id)}
            disabled={remove.isPending}
          />
        </View>
      ))}
      <Segmented label="Ngày" value={day} onChange={setDay} options={days} />
      <Field
        label="Giờ diễn ra tình huống"
        value={time}
        onChangeText={(t) => {
          setTime(t);
          setMsg(null);
        }}
        placeholder="Ví dụ: 07:30" // a bare "07:30" read as a filled-in value on a phone
        keyboardType="numbers-and-punctuation"
        maxLength={5}
      />
      <Segmented
        label="Nhắc trước"
        value={before}
        onChange={setBefore}
        options={REMIND_BEFORE_MIN.map((m) => ({ value: m, label: `${m} phút` }))}
      />
      {msg && <Banner tone={msg.tone}>{msg.text}</Banner>}
      <Button
        label="Đặt nhắc"
        variant="secondary"
        onPress={() => add.mutate()}
        loading={add.isPending}
        disabled={!time.trim()}
      />
    </View>
  );
}
