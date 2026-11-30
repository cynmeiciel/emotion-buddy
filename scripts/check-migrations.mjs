#!/usr/bin/env node
/**
 * Fast migration smoke test without Docker: applies supabase/migrations + seed.sql to an
 * in-memory Postgres (PGlite) with a minimal stub of Supabase's auth schema and roles,
 * then exercises RLS and the main RPCs.
 *
 * This is NOT a replacement for `supabase db reset` (real auth schema, real PostgREST);
 * run that too once Docker is available. See README.
 */
import { PGlite } from '@electric-sql/pglite';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const db = new PGlite({ extensions: { pgcrypto } });

const STUB = `
create schema auth;
create schema extensions;
create extension pgcrypto schema extensions;
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
grant usage on schema public, auth, extensions to anon, authenticated, service_role;
create table auth.users (
  instance_id uuid, id uuid primary key, aud text, role text, email text, encrypted_password text,
  email_confirmed_at timestamptz, raw_app_meta_data jsonb, raw_user_meta_data jsonb,
  created_at timestamptz, updated_at timestamptz, confirmation_token text, email_change text,
  email_change_token_new text, recovery_token text);
create table auth.identities (
  id uuid primary key, user_id uuid references auth.users(id) on delete cascade, provider_id text,
  identity_data jsonb, provider text, last_sign_in_at timestamptz, created_at timestamptz, updated_at timestamptz);
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant execute on function auth.uid() to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
`;

let failures = 0;
const ok = (name) => console.log(`  ✓ ${name}`);
const fail = (name, e) => {
  failures++;
  console.log(`  ✗ ${name}\n      ${e?.message ?? e}`);
};
async function expectError(name, fn, code) {
  try {
    await fn();
    fail(name, 'expected an error');
  } catch (e) {
    if (!String(e.message).includes(code)) fail(name, `expected ${code}, got: ${e.message}`);
    else ok(name);
  }
}
async function as(uid, fn) {
  await db.exec(
    `set role authenticated; select set_config('request.jwt.claim.sub', '${uid}', false);`,
  );
  try {
    return await fn();
  } finally {
    await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false);`);
  }
}

console.log('Applying migrations to PGlite…');
await db.exec(STUB);
const files = readdirSync(join(root, 'supabase/migrations'))
  .filter((f) => f.endsWith('.sql'))
  .sort();
for (const f of files) {
  try {
    await db.exec(readFileSync(join(root, 'supabase/migrations', f), 'utf8'));
    ok(f);
  } catch (e) {
    fail(f, e);
    process.exit(1);
  }
}
try {
  await db.exec(readFileSync(join(root, 'supabase/seed.sql'), 'utf8'));
  ok('seed.sql');
} catch (e) {
  fail('seed.sql', e);
  process.exit(1);
}

const tables = await db.query(
  `select count(*)::int n from information_schema.tables where table_schema = 'public' and table_type = 'BASE TABLE'`,
);
tables.rows[0].n === 17
  ? ok('17 business tables')
  : fail('17 business tables', `found ${tables.rows[0].n}`);

const DEMO = '11111111-1111-4111-8111-111111111111';
const CHILD = '22222222-2222-4222-8222-222222222222';
const OTHER = '99999999-9999-4999-8999-999999999999';
await db.exec(`insert into auth.users (id, email) values ('${OTHER}', 'other@test')`);

console.log('RLS');
await as(OTHER, async () => {
  const r = await db.query(`select count(*)::int n from public.children`);
  r.rows[0].n === 0
    ? ok('other account sees no children')
    : fail('other account sees no children', r.rows[0].n);
  const t = await db.query(`select count(*)::int n from public.tasks`);
  t.rows[0].n === 0
    ? ok('other account sees no tasks')
    : fail('other account sees no tasks', t.rows[0].n);
  await expectError(
    'other account cannot load child content',
    () => db.query(`select public.get_child_content('${CHILD}')`),
    'NOT_OWNER',
  );
});
await as(DEMO, async () => {
  const r = await db.query(`select count(*)::int n from public.tasks`);
  r.rows[0].n === 2 ? ok('owner sees own tasks') : fail('owner sees own tasks', r.rows[0].n);
  await expectError(
    'client cannot write tasks directly',
    () =>
      db
        .query(`update public.tasks set status = 'approved' where child_id = '${CHILD}'`)
        .then((x) => {
          if (x.affectedRows === 0) throw new Error('NO_ROWS (blocked by RLS)');
        }),
    'NO_ROWS',
  );
  await expectError(
    'client cannot consume quota',
    () => db.query(`select public.consume_ai_quota('${DEMO}', 20)`),
    'permission denied',
  );
});

console.log('RPC');
await as(DEMO, async () => {
  const c = (await db.query(`select public.get_child_content('${CHILD}') c`)).rows[0].c;
  c.tasks.length === 1 && c.tasks[0].status === 'approved'
    ? ok('child content has only approved tasks')
    : fail('child content has only approved tasks', JSON.stringify(c.tasks.map((t) => t.status)));
  c.today?.items?.length === 4
    ? ok("today's schedule with 4 items")
    : fail("today's schedule", JSON.stringify(c.today));
  c.child.parent_id === undefined
    ? ok('child snapshot hides parent_id')
    : fail('child snapshot hides parent_id', c.child.parent_id);

  const saved = (
    await db.query(`select public.save_task($1::jsonb) r`, [
      JSON.stringify({
        child_id: CHILD,
        title: 'Rửa tay',
        steps: [
          { text: 'Mở vòi', icon_key: 'wash_hands' },
          { text: 'Xoa xà phòng', icon_key: 'wash_hands' },
        ],
      }),
    ])
  ).rows[0].r;
  saved.revision === 1 && saved.status === 'draft'
    ? ok('save_task creates a manual draft')
    : fail('save_task', JSON.stringify(saved));
  await expectError(
    'stale revision → CONFLICT',
    () =>
      db.query(`select public.save_task($1::jsonb)`, [
        JSON.stringify({
          id: saved.id,
          revision: 99,
          child_id: CHILD,
          title: 'x',
          steps: [{ text: 'a', icon_key: 'cup' }],
        }),
      ]),
    'CONFLICT',
  );

  await expectError(
    '4th child refused',
    async () => {
      await db.query(
        `insert into public.children (parent_id, nickname, birth_year) values ('${DEMO}', 'B2', 2019)`,
      );
      await db.query(
        `insert into public.children (parent_id, nickname, birth_year) values ('${DEMO}', 'B3', 2019)`,
      );
      await db.query(
        `insert into public.children (parent_id, nickname, birth_year) values ('${DEMO}', 'B4', 2019)`,
      );
    },
    'Tối đa 3',
  );

  const logId = '77777777-7777-4777-8777-777777777777';
  const log = {
    id: logId,
    child_id: CHILD,
    task_id: '33333333-3333-4333-8333-333333333301',
    completed_at: '2026-12-01T00:10:00Z',
    for_date: '2026-12-01',
    item_label_snapshot: 'Đánh răng',
  };
  const a1 = (
    await db.query(`select public.record_activity_log($1::jsonb) r`, [JSON.stringify(log)])
  ).rows[0].r;
  const a2 = (
    await db.query(`select public.record_activity_log($1::jsonb) r`, [JSON.stringify(log)])
  ).rows[0].r;
  a1 === 'ACK' && a2 === 'ACK'
    ? ok('activity log is idempotent (same UUID → ACK)')
    : fail('idempotent log', `${a1} ${a2}`);
  await expectError(
    'same UUID, different payload → CONFLICT',
    () =>
      db.query(`select public.record_activity_log($1::jsonb)`, [
        JSON.stringify({ ...log, for_date: '2026-12-02' }),
      ]),
    'CONFLICT',
  );

  const hourAgo = new Date(Date.now() - 3_600_000).toISOString();
  const twoHoursAgo = new Date(Date.now() - 7_200_000).toISOString();
  const obs = {
    id: '88888888-8888-4888-8888-888888888888',
    child_id: CHILD,
    occurred_at: hourAgo,
    what: 'Bé vui',
    updated_at: hourAgo,
  };
  const o1 = (
    await db.query(`select public.upsert_observation($1::jsonb) r`, [JSON.stringify(obs)])
  ).rows[0].r;
  const o2 = (
    await db.query(`select public.upsert_observation($1::jsonb) r`, [
      JSON.stringify({ ...obs, what: 'cũ', updated_at: twoHoursAgo }),
    ])
  ).rows[0].r;
  o1.status === 'applied' && o2.status === 'stale'
    ? ok('observation: newer wins, older is stale')
    : fail('observation LWW', `${o1.status} ${o2.status}`);

  const stats = (
    await db.query(
      `select public.get_week_stats('${CHILD}', date_trunc('week', public.app_today())::date) s`,
    )
  ).rows[0].s;
  stats.by_day.length === 7
    ? ok('week stats has 7 days')
    : fail('week stats', JSON.stringify(stats));
  await expectError(
    'future device time rejected',
    () =>
      db.query(`select public.upsert_observation($1::jsonb)`, [
        JSON.stringify({ ...obs, updated_at: new Date(Date.now() + 86_400_000).toISOString() }),
      ]),
    'INVALID_INPUT',
  );
});

console.log('Service role helpers');
await db.exec(`set role service_role`);
const rem = (await db.query(`select public.consume_ai_quota('${DEMO}', 2) r`)).rows[0].r;
await db.query(`select public.consume_ai_quota('${DEMO}', 2)`);
rem === 1 ? ok('consume_ai_quota returns remaining') : fail('consume_ai_quota', rem);
await expectError(
  'quota exhausted → RATE_LIMIT',
  () => db.query(`select public.consume_ai_quota('${DEMO}', 2)`),
  'RATE_LIMIT',
);
await db.query(`select public.refund_ai_quota('${DEMO}')`);
(await db.query(`select public.consume_ai_quota('${DEMO}', 2) r`)).rows[0].r === 0
  ? ok('refund restores one request')
  : fail('refund', '');
const ap = (
  await db.query(
    `select public.approve_content_internal('${DEMO}', 'task', '33333333-3333-4333-8333-333333333302', 1, '[]'::jsonb) r`,
  )
).rows[0].r;
ap.status === 'approved'
  ? ok('approve_content_internal approves at current revision')
  : fail('approve', JSON.stringify(ap));
await db.exec(`reset role`);

console.log(failures ? `\n${failures} check(s) failed` : '\nAll migration checks passed');
process.exit(failures ? 1 : 0);
