/**
 * OfflineStore (report Hình 14–15). Child Mode reads ONLY from here — it never calls the network.
 * recordProgressAndEnqueue writes progress, the local log and the outbox entry in ONE transaction,
 * so the UI never shows "done" for something that was not persisted (report §4.5.1).
 */
import type {
  ActivityLog,
  Checkin,
  Child,
  ChildContent,
  Observation,
  PendingAction,
  PendingActionType,
  Schedule,
  Story,
  StoryRead,
  Task,
} from '@shared/types.ts';
import { getDb } from './database';

type CachedKind = 'child' | 'today' | 'task' | 'story';

export interface ProgressRow {
  item_id: string;
  current_step: number;
  completed: boolean;
  content_revision: number | null;
  log_id: string | null;
}

export type ScheduleItemWithAvailability = Schedule['items'][number] & { available: boolean };
export type ChildToday = Omit<Schedule, 'items'> & { items: ScheduleItemWithAvailability[] };
export type LocalChildContent = Omit<ChildContent, 'today'> & { today: ChildToday | null };

export class OfflineStore {
  constructor(readonly accountId: string) {}

  // ---------- content cache ----------

  async getChildContent(childId: string): Promise<LocalChildContent | null> {
    const db = await getDb();
    const rows = await db.getAllAsync<{ kind: CachedKind; json: string; updated_at: string }>(
      'SELECT kind, json, updated_at FROM cached_content WHERE account_id = ? AND child_id = ?',
      this.accountId,
      childId,
    );
    const child = rows.find((r) => r.kind === 'child');
    if (!child) return null;
    const parse = <T>(kind: CachedKind) =>
      rows.filter((r) => r.kind === kind).map((r) => JSON.parse(r.json) as T);
    return {
      child: JSON.parse(child.json) as Child,
      today: parse<ChildToday>('today')[0] ?? null,
      tasks: parse<Task>('task'),
      stories: parse<Story & { reminder_today: boolean }>('story'),
      completed_today: [],
      generated_at: child.updated_at,
    };
  }

  /** Replace the whole cache of one child atomically (snapshot sync, report §4.7.2 rule 3). */
  async putChildContent(
    childId: string,
    content: LocalChildContent,
    forDate: string,
  ): Promise<void> {
    const db = await getDb();
    const now = content.generated_at;
    await db.withExclusiveTransactionAsync(async (tx) => {
      await tx.runAsync(
        'DELETE FROM cached_content WHERE account_id = ? AND child_id = ?',
        this.accountId,
        childId,
      );
      const put = (kind: CachedKind, id: string, value: unknown) =>
        tx.runAsync(
          'INSERT INTO cached_content (account_id, child_id, kind, id, json, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
          this.accountId,
          childId,
          kind,
          id,
          JSON.stringify(value),
          now,
        );
      await put('child', childId, content.child);
      if (content.today) await put('today', content.today.id, content.today);
      for (const t of content.tasks) await put('task', t.id, t);
      for (const s of content.stories) await put('story', s.id, s);

      // merge server completion history: an item done on another device stays done here
      for (const log of content.completed_today) {
        const itemId = log.schedule_item_id ?? log.task_id;
        if (!itemId) continue;
        await tx.runAsync(
          `INSERT INTO local_progress (account_id, child_id, for_date, item_id, current_step, completed, log_id)
           VALUES (?, ?, ?, ?, 0, 1, ?)
           ON CONFLICT (account_id, child_id, for_date, item_id) DO UPDATE SET completed = 1, log_id = excluded.log_id`,
          this.accountId,
          childId,
          forDate,
          itemId,
          log.id,
        );
      }
      await tx.runAsync(
        `INSERT INTO sync_state (account_id, child_id, last_synced_at) VALUES (?, ?, ?)
         ON CONFLICT (account_id, child_id) DO UPDATE SET last_synced_at = excluded.last_synced_at`,
        this.accountId,
        childId,
        new Date().toISOString(),
      );
    });
  }

  async removeChild(childId: string): Promise<void> {
    const db = await getDb();
    await db.withExclusiveTransactionAsync(async (tx) => {
      for (const table of ['cached_content', 'local_progress', 'sync_state']) {
        await tx.runAsync(
          `DELETE FROM ${table} WHERE account_id = ? AND child_id = ?`,
          this.accountId,
          childId,
        );
      }
    });
  }

  async cachedChildIds(): Promise<string[]> {
    const db = await getDb();
    const rows = await db.getAllAsync<{ child_id: string }>(
      "SELECT DISTINCT child_id FROM cached_content WHERE account_id = ? AND kind = 'child'",
      this.accountId,
    );
    return rows.map((r) => r.child_id);
  }

  async lastSyncedAt(childId: string): Promise<string | null> {
    const db = await getDb();
    const r = await db.getFirstAsync<{ last_synced_at: string }>(
      'SELECT last_synced_at FROM sync_state WHERE account_id = ? AND child_id = ?',
      this.accountId,
      childId,
    );
    return r?.last_synced_at ?? null;
  }

  // ---------- progress ----------

  async progress(childId: string, forDate: string): Promise<Map<string, ProgressRow>> {
    const db = await getDb();
    const rows = await db.getAllAsync<{
      item_id: string;
      current_step: number;
      completed: number;
      content_revision: number | null;
      log_id: string | null;
    }>(
      'SELECT item_id, current_step, completed, content_revision, log_id FROM local_progress WHERE account_id = ? AND child_id = ? AND for_date = ?',
      this.accountId,
      childId,
      forDate,
    );
    return new Map(rows.map((r) => [r.item_id, { ...r, completed: r.completed === 1 }]));
  }

  /** Step position inside a task; no server write (only completion is logged). */
  async setStep(
    childId: string,
    forDate: string,
    itemId: string,
    step: number,
    contentRevision: number,
  ): Promise<void> {
    const db = await getDb();
    await db.runAsync(
      `INSERT INTO local_progress (account_id, child_id, for_date, item_id, current_step, completed, content_revision)
       VALUES (?, ?, ?, ?, ?, 0, ?)
       ON CONFLICT (account_id, child_id, for_date, item_id)
       DO UPDATE SET current_step = excluded.current_step, content_revision = excluded.content_revision`,
      this.accountId,
      childId,
      forDate,
      itemId,
      step,
      contentRevision,
    );
  }

  /** Marks an item done and queues its activity log in one transaction. Idempotent per item/day. */
  async recordProgressAndEnqueue(log: ActivityLog, itemId: string): Promise<void> {
    const db = await getDb();
    await db.withExclusiveTransactionAsync(async (tx) => {
      const existing = await tx.getFirstAsync<{ completed: number }>(
        'SELECT completed FROM local_progress WHERE account_id = ? AND child_id = ? AND for_date = ? AND item_id = ?',
        this.accountId,
        log.child_id,
        log.for_date,
        itemId,
      );
      if (existing?.completed === 1) return; // never count the same item twice in a day
      await tx.runAsync(
        `INSERT INTO local_progress (account_id, child_id, for_date, item_id, current_step, completed, log_id)
         VALUES (?, ?, ?, ?, 0, 1, ?)
         ON CONFLICT (account_id, child_id, for_date, item_id) DO UPDATE SET completed = 1, log_id = excluded.log_id`,
        this.accountId,
        log.child_id,
        log.for_date,
        itemId,
        log.id,
      );
      await this.insertPending(tx, 'activity_log', log.child_id, log.id, log);
    });
  }

  async enqueueStoryRead(read: StoryRead): Promise<void> {
    const db = await getDb();
    await db.withExclusiveTransactionAsync((tx) =>
      this.insertPending(tx, 'story_read', read.child_id, read.id, read),
    );
  }

  async enqueueCheckin(c: Checkin): Promise<void> {
    const db = await getDb();
    await db.withExclusiveTransactionAsync((tx) =>
      this.insertPending(tx, 'checkin', c.child_id, c.id, c),
    );
  }

  /** Parent observation saved offline: local copy + outbox entry (one per observation id). */
  async saveObservation(o: Observation): Promise<void> {
    const db = await getDb();
    await db.withExclusiveTransactionAsync(async (tx) => {
      await tx.runAsync(
        `INSERT INTO local_observations (id, account_id, child_id, payload, updated_at, deleted) VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT (id) DO UPDATE SET payload = excluded.payload, updated_at = excluded.updated_at, deleted = excluded.deleted`,
        o.id,
        this.accountId,
        o.child_id,
        JSON.stringify(o),
        o.updated_at,
        o.deleted ? 1 : 0,
      );
      await tx.runAsync(
        'DELETE FROM pending_actions WHERE id = ? AND account_id = ?',
        o.id,
        this.accountId,
      );
      await this.insertPending(tx, 'observation', o.child_id, o.id, o);
    });
  }

  async localObservations(childId: string): Promise<Observation[]> {
    const db = await getDb();
    const rows = await db.getAllAsync<{ payload: string }>(
      'SELECT payload FROM local_observations WHERE account_id = ? AND child_id = ? AND deleted = 0',
      this.accountId,
      childId,
    );
    return rows.map((r) => JSON.parse(r.payload) as Observation);
  }

  // ---------- outbox ----------

  private async insertPending(
    tx: { runAsync: (sql: string, ...params: (string | number | null)[]) => Promise<unknown> },
    type: PendingActionType,
    childId: string,
    id: string,
    payload: unknown,
  ): Promise<void> {
    const now = new Date().toISOString();
    await tx.runAsync(
      `INSERT OR IGNORE INTO pending_actions (id, account_id, child_id, type, payload, created_at, next_retry_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      id,
      this.accountId,
      childId,
      type,
      JSON.stringify(payload),
      now,
      now,
    );
  }

  async pending(onlyDue = false): Promise<PendingAction[]> {
    const db = await getDb();
    const rows = await db.getAllAsync<Omit<PendingAction, 'payload'> & { payload: string }>(
      `SELECT * FROM pending_actions WHERE account_id = ? ${onlyDue ? "AND status = 'pending' AND next_retry_at <= ?" : ''}
       ORDER BY created_at`,
      ...(onlyDue ? [this.accountId, new Date().toISOString()] : [this.accountId]),
    );
    return rows.map((r) => ({ ...r, payload: JSON.parse(r.payload) }));
  }

  async ack(id: string, serverObservation?: Observation): Promise<void> {
    const db = await getDb();
    await db.withExclusiveTransactionAsync(async (tx) => {
      if (serverObservation) {
        // keep the server's version locally before dropping the outbox entry
        await tx.runAsync(
          'UPDATE local_observations SET payload = ?, updated_at = ?, deleted = ? WHERE id = ? AND account_id = ?',
          JSON.stringify(serverObservation),
          serverObservation.updated_at,
          serverObservation.deleted ? 1 : 0,
          serverObservation.id,
          this.accountId,
        );
      }
      await tx.runAsync(
        'DELETE FROM pending_actions WHERE id = ? AND account_id = ?',
        id,
        this.accountId,
      );
    });
  }

  async markFailed(
    id: string,
    attempts: number,
    nextRetryAt: string | null,
    error: string,
  ): Promise<void> {
    const db = await getDb();
    await db.runAsync(
      `UPDATE pending_actions SET attempts = ?, next_retry_at = COALESCE(?, next_retry_at),
         status = CASE WHEN ? IS NULL THEN 'needs_attention' ELSE 'pending' END, last_error = ?
       WHERE id = ? AND account_id = ?`,
      attempts,
      nextRetryAt,
      nextRetryAt,
      error,
      id,
      this.accountId,
    );
  }

  /** Parent chose "Thử lại" on items needing attention. */
  async retryNeedsAttention(): Promise<void> {
    const db = await getDb();
    await db.runAsync(
      "UPDATE pending_actions SET status = 'pending', attempts = 0, next_retry_at = ? WHERE account_id = ? AND status = 'needs_attention'",
      new Date().toISOString(),
      this.accountId,
    );
  }
}
