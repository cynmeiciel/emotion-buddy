/**
 * SyncEngine (report §4.7.2). Foreground only, one run per account at a time, no background tasks.
 *  - push: outbox in creation order; same UUID resend → server ACK (no duplicates)
 *  - pull: full snapshot per child via get_child_content; replace cache in one transaction
 *  - retry: 30 s → 2 min → 10 min → 1 h, then "needs attention" (never deleted)
 * Triggers: sign-in, app foreground, connectivity restored, after save/approve/archive,
 * before entering Child Mode (see src/hooks/useSyncTriggers.ts).
 */
import type { Observation, PendingAction } from '@shared/types.ts';
import { SYNC_MAX_ATTEMPTS, SYNC_RETRY_DELAYS_MS } from '@shared/constants.ts';
import { localDate } from '@shared/dates.ts';
import { supabase } from '@/lib/supabase';
import { AppError, fromPostgrest } from '@/lib/errors';
import { OfflineStore, type LocalChildContent } from '@/lib/db/offlineStore';

const RPC_BY_TYPE: Record<PendingAction['type'], string> = {
  activity_log: 'record_activity_log',
  story_read: 'record_story_read',
  checkin: 'record_checkin',
  observation: 'upsert_observation',
};

export type SyncResult =
  | { ok: true; pushed: number; failed: number }
  | { ok: false; reason: 'unauthorized' | 'offline' | 'account_changed' };

const running = new Map<string, Promise<SyncResult>>();

async function currentAccount(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  return data.session?.user.id ?? null;
}

export async function flush(
  store: OfflineStore,
): Promise<{ pushed: number; failed: number; unauthorized: boolean }> {
  let pushed = 0;
  let failed = 0;
  for (const action of await store.pending(true)) {
    const { data, error } = await supabase.rpc(RPC_BY_TYPE[action.type], { p: action.payload });
    if (!error) {
      const server =
        action.type === 'observation'
          ? ((data as { row?: Observation })?.row ?? undefined)
          : undefined;
      await store.ack(action.id, server);
      pushed++;
      continue;
    }
    const e = fromPostgrest(error);
    if (e.code === 'UNAUTHORIZED') return { pushed, failed, unauthorized: true }; // stop, keep the queue
    failed++;
    const attempts = action.attempts + 1;
    const permanent = e.code === 'INVALID_INPUT' || e.code === 'NOT_OWNER' || e.code === 'CONFLICT';
    const delay = SYNC_RETRY_DELAYS_MS[Math.min(attempts - 1, SYNC_RETRY_DELAYS_MS.length - 1)]!;
    const next =
      permanent || attempts >= SYNC_MAX_ATTEMPTS
        ? null
        : new Date(Date.now() + delay).toISOString();
    await store.markFailed(action.id, attempts, next, `${e.code}: ${e.message}`.slice(0, 200));
    if (e.code === 'NETWORK') break; // the rest will fail too
  }
  return { pushed, failed, unauthorized: false };
}

export async function pullChild(store: OfflineStore, childId: string): Promise<void> {
  const forDate = localDate();
  const { data, error } = await supabase.rpc('get_child_content', {
    p_child: childId,
    p_date: forDate,
  });
  if (error) throw fromPostgrest(error);
  if ((await currentAccount()) !== store.accountId)
    throw new AppError('UNAUTHORIZED', 'account changed');
  await store.putChildContent(childId, data as LocalChildContent, forDate);
}

export async function pullAll(store: OfflineStore): Promise<void> {
  const { data, error } = await supabase.from('children').select('id');
  if (error) throw fromPostgrest(error);
  const ids = (data ?? []).map((c) => c.id as string);
  for (const id of ids) await pullChild(store, id);
  for (const stale of await store.cachedChildIds())
    if (!ids.includes(stale)) await store.removeChild(stale);
}

/** Push then pull. Concurrent calls for the same account share one run. */
export function syncNow(accountId: string, opts: { childId?: string } = {}): Promise<SyncResult> {
  const existing = running.get(accountId);
  if (existing) return existing;
  const run = (async (): Promise<SyncResult> => {
    const store = new OfflineStore(accountId);
    if ((await currentAccount()) !== accountId) return { ok: false, reason: 'account_changed' };
    try {
      const pushRes = await flush(store);
      if (pushRes.unauthorized) return { ok: false, reason: 'unauthorized' };
      if (opts.childId) await pullChild(store, opts.childId);
      else await pullAll(store);
      return { ok: true, pushed: pushRes.pushed, failed: pushRes.failed };
    } catch (e) {
      if (e instanceof AppError && e.code === 'UNAUTHORIZED')
        return { ok: false, reason: 'unauthorized' };
      return { ok: false, reason: 'offline' }; // cache untouched; Child Mode keeps working
    }
  })().finally(() => running.delete(accountId));
  running.set(accountId, run);
  return run;
}
