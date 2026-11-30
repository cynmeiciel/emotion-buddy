/**
 * On-device SQLite (report §4.7.1, Bảng 46). One database, every row scoped by account_id
 * (and child_id) so accounts never see each other's cache on a shared phone.
 * Migrations use PRAGMA user_version (expo-sqlite docs pattern).
 */
import * as SQLite from 'expo-sqlite';

const DB_NAME = 'emotion-buddy.db';
const DATABASE_VERSION = 1;

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

export function getDb(): Promise<SQLite.SQLiteDatabase> {
  dbPromise ??= (async () => {
    const db = await SQLite.openDatabaseAsync(DB_NAME);
    await migrate(db);
    return db;
  })();
  return dbPromise;
}

async function migrate(db: SQLite.SQLiteDatabase): Promise<void> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let version = row?.user_version ?? 0;
  if (version >= DATABASE_VERSION) return;

  if (version === 0) {
    await db.execAsync(`
      PRAGMA journal_mode = WAL;

      -- Approved content + child profile the child mode may show. Never drafts.
      CREATE TABLE IF NOT EXISTS cached_content (
        account_id TEXT NOT NULL,
        child_id   TEXT NOT NULL,
        kind       TEXT NOT NULL CHECK (kind IN ('child', 'today', 'task', 'story')),
        id         TEXT NOT NULL,
        json       TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        PRIMARY KEY (account_id, child_id, kind, id)
      );

      -- Progress per schedule item / task, survives app kills and queue flushes.
      CREATE TABLE IF NOT EXISTS local_progress (
        account_id       TEXT NOT NULL,
        child_id         TEXT NOT NULL,
        for_date         TEXT NOT NULL,
        item_id          TEXT NOT NULL,
        current_step     INTEGER NOT NULL DEFAULT 0,
        completed        INTEGER NOT NULL DEFAULT 0,
        content_revision INTEGER,
        log_id           TEXT,
        PRIMARY KEY (account_id, child_id, for_date, item_id)
      );

      -- Parent's observations written offline (Parent Mode), merged with the server.
      CREATE TABLE IF NOT EXISTS local_observations (
        id         TEXT PRIMARY KEY NOT NULL,
        account_id TEXT NOT NULL,
        child_id   TEXT NOT NULL,
        payload    TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        deleted    INTEGER NOT NULL DEFAULT 0
      );

      -- Durable outbox. id = UUID of the record it carries (idempotent server writes).
      CREATE TABLE IF NOT EXISTS pending_actions (
        id            TEXT PRIMARY KEY NOT NULL,
        account_id    TEXT NOT NULL,
        child_id      TEXT NOT NULL,
        type          TEXT NOT NULL,
        payload       TEXT NOT NULL,
        created_at    TEXT NOT NULL,
        attempts      INTEGER NOT NULL DEFAULT 0,
        next_retry_at TEXT NOT NULL,
        status        TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'needs_attention')),
        last_error    TEXT
      );
      CREATE INDEX IF NOT EXISTS pending_actions_due ON pending_actions (account_id, status, next_retry_at);

      CREATE TABLE IF NOT EXISTS local_reminders (
        reminder_id     TEXT PRIMARY KEY NOT NULL,
        account_id      TEXT NOT NULL,
        notification_id TEXT,
        fire_at         TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS sync_state (
        account_id     TEXT NOT NULL,
        child_id       TEXT NOT NULL,
        last_synced_at TEXT NOT NULL,
        PRIMARY KEY (account_id, child_id)
      );
    `);
    version = 1;
  }
  // if (version === 1) { ...next migration...; version = 2; }
  await db.execAsync(`PRAGMA user_version = ${DATABASE_VERSION}`);
}

/** Sign-out / account deletion: remove everything of this account from the device (report §4.7.2 rule 6). */
export async function wipeAccount(accountId: string): Promise<void> {
  const db = await getDb();
  await db.withExclusiveTransactionAsync(async (tx) => {
    for (const table of [
      'cached_content',
      'local_progress',
      'local_observations',
      'pending_actions',
      'local_reminders',
      'sync_state',
    ]) {
      await tx.runAsync(`DELETE FROM ${table} WHERE account_id = ?`, accountId);
    }
  });
}
