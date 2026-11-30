/**
 * Sign-out and account deletion (report §4.7.2 rule 6, FR-03).
 * Not reachable from Child Mode.
 */
import { supabase } from '@/lib/supabase';
import { wipeAccount } from '@/lib/db/database';
import { OfflineStore } from '@/lib/db/offlineStore';
import { cancelAll } from '@/lib/reminders';
import { syncNow } from '@/lib/sync/syncEngine';
import { useChildMode } from '@/stores/childMode';
import { fromFunctions } from '@/lib/errors';
import { clearExports } from '@/lib/pdf/exporter';

export async function pendingCount(accountId: string): Promise<number> {
  return (await new OfflineStore(accountId).pending()).length;
}

/** Try to send pending data first; returns how many items are still unsent. */
export async function syncBeforeSignOut(accountId: string): Promise<number> {
  await syncNow(accountId);
  return pendingCount(accountId);
}

/** Wipes local data of this account. Caller must have warned about unsent items first. */
export async function signOutAndWipe(accountId: string): Promise<void> {
  await cancelAll(accountId);
  await wipeAccount(accountId);
  clearExports();
  useChildMode.getState().reset();
  await supabase.auth.signOut();
}

export async function deleteAccount(
  accountId: string,
  email: string,
  password: string,
): Promise<void> {
  // fresh credentials: delete-account refuses sessions older than 10 minutes
  const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
  if (authError) throw new Error('Mật khẩu chưa đúng');
  const { error } = await supabase.functions.invoke('delete-account', {
    body: { confirm: 'XOA TAI KHOAN' },
  });
  if (error) throw await fromFunctions(error);
  await cancelAll(accountId);
  await wipeAccount(accountId);
  clearExports();
  useChildMode.getState().reset();
  await supabase.auth.signOut({ scope: 'local' });
}
