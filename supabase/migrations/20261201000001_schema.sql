-- Emotion Buddy — schema (report §4.4): 17 business tables, not counting auth.users.
-- Enums are text + CHECK so values match the TypeScript unions in _shared/domain/types.ts.

-- ============ accounts & children ============

create table public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  display_name  text check (char_length(display_name) <= 60),
  consented_at  timestamptz,
  created_at    timestamptz not null default now()
);

create table public.children (
  id               uuid primary key default gen_random_uuid(),
  parent_id        uuid not null references public.profiles (id) on delete cascade,
  nickname         text not null check (char_length(btrim(nickname)) between 1 and 20),
  birth_year       int  not null check (birth_year between 2000 and 2100),
  pronoun          text not null default 'con' check (pronoun in ('con', 'bé', 'mình', 'em')),
  reading_level    text not null default 'listen' check (reading_level in ('listen', 'read')),
  sound_level      text not null default 'low' check (sound_level in ('off', 'low', 'medium')),
  motion_level     text not null default 'reduced' check (motion_level in ('off', 'reduced', 'normal')),
  font_scale       int  not null default 1 check (font_scale in (1, 2, 3)),
  tts_rate         numeric(3, 2) not null default 0.9 check (tts_rate between 0.5 and 1.5),
  checkin_enabled  boolean not null default false,
  checkin_options  text[] not null default array['happy', 'sad', 'angry', 'scared', 'too_loud', 'tired', 'hungry', 'hurt', 'unknown'],
  breath_seconds   int  not null default 4 check (breath_seconds between 3 and 8),
  calm_sound       text,
  updated_at       timestamptz not null default now()
);
create index children_parent_idx on public.children (parent_id);

-- ============ schedules & tasks ============

create table public.tasks (
  id            uuid primary key default gen_random_uuid(),
  child_id      uuid not null references public.children (id) on delete cascade,
  title         text not null check (char_length(btrim(title)) between 1 and 60),
  note          text check (char_length(note) <= 200),
  prompt_level  text not null default 'full' check (prompt_level in ('full', 'medium', 'low')),
  source        text not null check (source in ('ai', 'manual')),
  status        text not null default 'draft' check (status in ('draft', 'approved', 'archived')),
  flags         jsonb not null default '[]'::jsonb check (jsonb_typeof(flags) = 'array'),
  approved_at   timestamptz,
  updated_at    timestamptz not null default now(),
  revision      int not null default 1 check (revision >= 1),
  constraint tasks_approved_at_chk check ((status = 'approved') = (approved_at is not null))
);
create index tasks_child_status_idx on public.tasks (child_id, status);

create table public.task_steps (
  id        uuid primary key default gen_random_uuid(),
  task_id   uuid not null references public.tasks (id) on delete cascade,
  position  int  not null check (position >= 0),
  text      text not null check (char_length(btrim(text)) between 1 and 80),
  icon_key  text not null,
  unique (task_id, position)
);

create table public.schedules (
  id           uuid primary key default gen_random_uuid(),
  child_id     uuid not null references public.children (id) on delete cascade,
  title        text not null default 'Hôm nay' check (char_length(title) <= 60),
  is_template  boolean not null default false,
  for_date     date,
  updated_at   timestamptz not null default now(),
  revision     int not null default 1 check (revision >= 1),
  constraint schedules_kind_chk check (is_template = (for_date is null))
);
-- one day-schedule per child per day; templates are unrestricted (report §4.4.4)
create unique index schedules_child_day_uq on public.schedules (child_id, for_date) where not is_template;

create table public.schedule_items (
  id           uuid primary key default gen_random_uuid(),
  schedule_id  uuid not null references public.schedules (id) on delete cascade,
  position     int  not null check (position >= 0),
  kind         text not null check (kind in ('activity', 'task')),
  icon_key     text not null,
  label        text not null check (char_length(btrim(label)) between 1 and 40),
  task_id      uuid references public.tasks (id) on delete cascade,
  at_time      time,
  constraint schedule_items_kind_chk check ((kind = 'task') = (task_id is not null)),
  unique (schedule_id, position)
);
create index schedule_items_task_idx on public.schedule_items (task_id);

-- ============ social stories ============

create table public.stories (
  id               uuid primary key default gen_random_uuid(),
  child_id         uuid not null references public.children (id) on delete cascade,
  title            text not null check (char_length(btrim(title)) between 1 and 80),
  situation        text not null check (char_length(situation) <= 100),
  target_behavior  text not null check (char_length(target_behavior) <= 100),
  place            text check (char_length(place) <= 60),
  source           text not null check (source in ('ai', 'manual')),
  status           text not null default 'draft' check (status in ('draft', 'approved', 'archived')),
  flags            jsonb not null default '[]'::jsonb check (jsonb_typeof(flags) = 'array'),
  approved_at      timestamptz,
  updated_at       timestamptz not null default now(),
  revision         int not null default 1 check (revision >= 1),
  constraint stories_approved_at_chk check ((status = 'approved') = (approved_at is not null))
);
create index stories_child_status_idx on public.stories (child_id, status);

create table public.story_pages (
  id        uuid primary key default gen_random_uuid(),
  story_id  uuid not null references public.stories (id) on delete cascade,
  position  int  not null check (position >= 0),
  text      text not null check (char_length(btrim(text)) between 1 and 240),
  icon_key  text not null,
  unique (story_id, position)
);

create table public.story_questions (
  id             uuid primary key default gen_random_uuid(),
  story_id       uuid not null references public.stories (id) on delete cascade,
  position       int  not null check (position >= 0),
  prompt         text not null check (char_length(btrim(prompt)) between 1 and 100),
  options        jsonb not null check (jsonb_typeof(options) = 'array' and jsonb_array_length(options) between 2 and 3),
  correct_index  int  not null,
  constraint story_questions_answer_chk check (correct_index >= 0 and correct_index < jsonb_array_length(options)),
  unique (story_id, position)
);

create table public.story_reminders (
  id                 uuid primary key default gen_random_uuid(),
  story_id           uuid not null references public.stories (id) on delete cascade,
  event_at           timestamptz not null,
  remind_before_min  int not null check (remind_before_min in (15, 30, 60)),
  device_id          text not null check (char_length(device_id) <= 100),
  created_at         timestamptz not null default now()
);
create index story_reminders_story_idx on public.story_reminders (story_id);

create table public.story_reads (
  id                    uuid primary key,  -- client-generated (idempotent sync)
  child_id              uuid not null references public.children (id) on delete cascade,
  story_id              uuid references public.stories (id) on delete set null,
  pages_viewed          int  not null check (pages_viewed >= 0),
  answers               jsonb not null default '[]'::jsonb check (jsonb_typeof(answers) = 'array'),
  read_at               timestamptz not null,
  story_title_snapshot  text not null
);
create index story_reads_child_idx on public.story_reads (child_id, read_at);

-- ============ journal, activity, AI ============

create table public.observations (
  id           uuid primary key,  -- client-generated: can be created offline
  child_id     uuid not null references public.children (id) on delete cascade,
  occurred_at  timestamptz not null,
  place        text check (place in ('home', 'school', 'outside', 'other')),
  what         text not null check (char_length(btrim(what)) between 1 and 300),
  before_text  text check (char_length(before_text) <= 300),
  after_text   text check (char_length(after_text) <= 300),
  intensity    text check (intensity in ('mild', 'moderate', 'strong')),
  updated_at   timestamptz not null,
  deleted      boolean not null default false
);
create index observations_child_time_idx on public.observations (child_id, occurred_at) where not deleted;

create table public.activity_logs (
  id                   uuid primary key,  -- client-generated
  child_id             uuid not null references public.children (id) on delete cascade,
  schedule_item_id     uuid references public.schedule_items (id) on delete set null,
  task_id              uuid references public.tasks (id) on delete set null,
  completed_at         timestamptz not null,
  for_date             date not null,
  item_label_snapshot  text not null
);
create index activity_logs_child_day_idx on public.activity_logs (child_id, for_date);

create table public.checkins (
  id          uuid primary key,  -- client-generated
  child_id    uuid not null references public.children (id) on delete cascade,
  kind        text not null check (kind in ('emotion', 'body', 'unknown')),
  value       text not null check (char_length(value) <= 30),
  created_at  timestamptz not null
);
create index checkins_child_time_idx on public.checkins (child_id, created_at);

create table public.weekly_summaries (
  id          uuid primary key default gen_random_uuid(),
  child_id    uuid not null references public.children (id) on delete cascade,
  week_start  date not null check (extract(isodow from week_start) = 1),
  data_hash   text not null,
  payload     jsonb not null,
  flags       jsonb not null default '[]'::jsonb,
  created_at  timestamptz not null default now(),
  unique (child_id, week_start)
);

create table public.ai_usage (
  parent_id  uuid not null references public.profiles (id) on delete cascade,
  day        date not null,
  count      int  not null default 0 check (count >= 0),
  primary key (parent_id, day)
);

create table public.ai_feedback (
  id           bigint generated always as identity primary key,
  parent_id    uuid not null references public.profiles (id) on delete cascade,
  target_type  text not null check (target_type in ('task', 'story', 'weekly_summary')),
  target_id    uuid not null,  -- polymorphic; ownership checked by policy
  reason       text not null check (reason in ('khong_phu_hop', 'sai_su_that', 'qua_dai', 'kho_hieu', 'khac')),
  note         text check (char_length(note) <= 500),
  created_at   timestamptz not null default now()
);

-- ============ triggers ============

create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger children_touch before update on public.children for each row execute function public.touch_updated_at();

-- profile row for every auth user
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id) on conflict do nothing;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- max 3 children per account, safe under concurrent inserts (report §4.4.4)
create or replace function public.enforce_max_children() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtext('children:' || new.parent_id::text));
  if (select count(*) from public.children where parent_id = new.parent_id) >= 3 then
    raise exception 'INVALID_INPUT: Tối đa 3 hồ sơ bé' using errcode = 'P0001';
  end if;
  return new;
end $$;

create trigger children_max before insert on public.children
  for each row execute function public.enforce_max_children();

-- a task item must reference an approved task of the same child when added (report §4.4.4)
create or replace function public.check_schedule_item_task() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_child uuid;
  v_task_child uuid;
  v_status text;
begin
  if new.task_id is null then
    return new;
  end if;
  select child_id into v_child from public.schedules where id = new.schedule_id;
  select child_id, status into v_task_child, v_status from public.tasks where id = new.task_id;
  if v_task_child is distinct from v_child then
    raise exception 'INVALID_INPUT: Việc thuộc hồ sơ bé khác' using errcode = 'P0001';
  end if;
  if tg_op = 'INSERT' or new.task_id is distinct from old.task_id then
    if v_status <> 'approved' then
      raise exception 'INVALID_INPUT: Chỉ thêm việc đã duyệt vào lịch' using errcode = 'P0001';
    end if;
  end if;
  return new;
end $$;

create trigger schedule_items_task_chk before insert or update on public.schedule_items
  for each row execute function public.check_schedule_item_task();
