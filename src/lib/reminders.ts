/**
 * ReminderService (report §4.7.3, FR-22). Local notifications only — no push server.
 * fire_at = event_at − remind_before_min. Past times are never scheduled.
 * Without permission the reminder is still saved and the story is pinned in C4 on that day.
 */
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { getDb } from '@/lib/db/database';
import { deviceId } from '@/lib/device';
import { supabase } from '@/lib/supabase';

const CHANNEL = 'story-reminders';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false, // calm by default
    shouldSetBadge: false,
  }),
});

export async function ensurePermission(): Promise<boolean> {
  if (Platform.OS === 'android') {
    // Android 13+: the prompt only appears after a channel exists
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'Nhắc đọc truyện',
      // eslint-disable-next-line import/namespace -- enum is re-exported; tsc verifies it
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  return (await Notifications.requestPermissionsAsync()).granted;
}

export interface ReminderInput {
  reminderId: string;
  storyTitle: string;
  eventAt: Date;
  remindBeforeMin: 15 | 30 | 60;
}

export async function schedule(
  accountId: string,
  r: ReminderInput,
): Promise<'scheduled' | 'no_permission' | 'unavailable' | 'past'> {
  const fireAt = new Date(r.eventAt.getTime() - r.remindBeforeMin * 60_000);
  const db = await getDb();
  await cancel(accountId, r.reminderId);
  if (fireAt.getTime() <= Date.now()) return 'past';
  let notificationId: string | null = null;
  let granted = false;
  let unavailable = false;
  try {
    granted = await ensurePermission();
    if (granted) notificationId = await scheduleLocal(r.storyTitle, fireAt);
  } catch (e) {
    // The reminder row is already saved on the server; a phone that cannot schedule local
    // notifications (Expo Go limits, OEM restrictions) must not turn that into an error. The story
    // is still pinned in C4 on the day (FR-22).
    console.warn('[reminders] local notification unavailable:', e instanceof Error ? e.message : e);
    granted = false;
    unavailable = true;
  }
  await db.runAsync(
    `INSERT INTO local_reminders (reminder_id, account_id, notification_id, fire_at) VALUES (?, ?, ?, ?)
     ON CONFLICT (reminder_id) DO UPDATE SET notification_id = excluded.notification_id, fire_at = excluded.fire_at`,
    r.reminderId,
    accountId,
    notificationId,
    fireAt.toISOString(),
  );
  return granted ? 'scheduled' : unavailable ? 'unavailable' : 'no_permission';
}

async function scheduleLocal(storyTitle: string, fireAt: Date): Promise<string> {
  return Notifications.scheduleNotificationAsync({
    content: {
      title: 'Đến giờ đọc truyện cùng bé',
      body: `Đọc "${storyTitle}" trước khi đi nhé.`,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: fireAt,
      channelId: CHANNEL,
    },
  });
}

export async function cancel(accountId: string, reminderId: string): Promise<void> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ notification_id: string | null }>(
    'SELECT notification_id FROM local_reminders WHERE reminder_id = ? AND account_id = ?',
    reminderId,
    accountId,
  );
  if (row?.notification_id)
    await Notifications.cancelScheduledNotificationAsync(row.notification_id);
  await db.runAsync(
    'DELETE FROM local_reminders WHERE reminder_id = ? AND account_id = ?',
    reminderId,
    accountId,
  );
}

export async function cancelAll(accountId: string): Promise<void> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ reminder_id: string }>(
    'SELECT reminder_id FROM local_reminders WHERE account_id = ?',
    accountId,
  );
  for (const r of rows) await cancel(accountId, r.reminder_id);
}

/**
 * On app open: re-create notifications for this device's future reminders (OS may drop them
 * after reboot/battery saver) and cancel ones whose story is no longer approved.
 */
export async function resyncOnThisDevice(accountId: string): Promise<void> {
  const dev = await deviceId();
  const { data, error } = await supabase
    .from('story_reminders')
    .select('id, event_at, remind_before_min, story:stories!inner(title, status)')
    .eq('device_id', dev)
    .gt('event_at', new Date().toISOString());
  if (error || !data) return;
  const keep = new Set<string>();
  for (const r of data as unknown as {
    id: string;
    event_at: string;
    remind_before_min: 15 | 30 | 60;
    story: { title: string; status: string };
  }[]) {
    if (r.story.status !== 'approved') continue;
    keep.add(r.id);
    await schedule(accountId, {
      reminderId: r.id,
      storyTitle: r.story.title,
      eventAt: new Date(r.event_at),
      remindBeforeMin: r.remind_before_min,
    });
  }
  const db = await getDb();
  const local = await db.getAllAsync<{ reminder_id: string }>(
    'SELECT reminder_id FROM local_reminders WHERE account_id = ?',
    accountId,
  );
  for (const l of local) if (!keep.has(l.reminder_id)) await cancel(accountId, l.reminder_id);
}
