-- Business RPCs (report §4.6.1, Bảng 42) and service-role helpers for Edge Functions (§4.6.2).
-- Error convention: RAISE 'CODE: message' with SQLSTATE P0001. CODE ∈ ApiErrorCode (types.ts);
-- src/lib/errors.ts and _shared/http.ts parse the prefix.

create or replace function public.app_today() returns date
language sql stable set search_path = '' as $$
  select (now() at time zone 'Asia/Ho_Chi_Minh')::date;
$$;

create or replace function public.assert_my_child(cid uuid) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'UNAUTHORIZED: Phiên đăng nhập không hợp lệ' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.children c where c.id = cid and c.parent_id = auth.uid()) then
    raise exception 'NOT_OWNER: Không có quyền với hồ sơ này' using errcode = 'P0001';
  end if;
end $$;

-- ===================================================================
-- Schedules
-- ===================================================================

create or replace function public.save_schedule(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_id     uuid := nullif(p ->> 'id', '')::uuid;
  v_child  uuid := (p ->> 'child_id')::uuid;
  v_tmpl   boolean := coalesce((p ->> 'is_template')::boolean, false);
  v_date   date := case when coalesce((p ->> 'is_template')::boolean, false) then null else (p ->> 'for_date')::date end;
  v_items  jsonb := coalesce(p -> 'items', '[]'::jsonb);
  v_rev    int;
  v_cur    public.schedules%rowtype;
begin
  perform public.assert_my_child(v_child);
  if jsonb_array_length(v_items) not between 2 and 12 then
    raise exception 'INVALID_INPUT: Lịch trình cần 2–12 hoạt động' using errcode = 'P0001';
  end if;

  if v_id is null then
    insert into public.schedules (child_id, title, is_template, for_date)
    values (v_child, coalesce(nullif(p ->> 'title', ''), 'Hôm nay'), v_tmpl, v_date)
    returning id, revision into v_id, v_rev;
  else
    select * into v_cur from public.schedules where id = v_id for update;
    if not found or v_cur.child_id <> v_child then
      raise exception 'NOT_OWNER: Không tìm thấy lịch trình' using errcode = 'P0001';
    end if;
    if v_cur.revision <> (p ->> 'revision')::int then
      raise exception 'CONFLICT: Lịch trình đã được sửa ở nơi khác' using errcode = 'P0001';
    end if;
    update public.schedules
       set title = coalesce(nullif(p ->> 'title', ''), title), is_template = v_tmpl, for_date = v_date,
           revision = revision + 1, updated_at = now()
     where id = v_id
    returning revision into v_rev;
    delete from public.schedule_items where schedule_id = v_id;
  end if;

  insert into public.schedule_items (schedule_id, position, kind, icon_key, label, task_id, at_time)
  select v_id, (e.ord - 1)::int, coalesce(e.val ->> 'kind', 'activity'), e.val ->> 'icon_key', e.val ->> 'label',
         nullif(e.val ->> 'task_id', '')::uuid, nullif(e.val ->> 'at_time', '')::time
    from jsonb_array_elements(v_items) with ordinality as e(val, ord);

  return jsonb_build_object('id', v_id, 'revision', v_rev);
exception
  when unique_violation then
    raise exception 'CONFLICT: Bé đã có lịch cho ngày này' using errcode = 'P0001';
end $$;

-- Copies a template into an independent day schedule (no live link).
create or replace function public.apply_schedule_template(p_template uuid, p_date date, p_replace boolean default false)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_t     public.schedules%rowtype;
  v_old   uuid;
  v_new   uuid;
begin
  select * into v_t from public.schedules where id = p_template and is_template;
  if not found then
    raise exception 'NOT_OWNER: Không tìm thấy lịch mẫu' using errcode = 'P0001';
  end if;
  perform public.assert_my_child(v_t.child_id);

  select id into v_old from public.schedules where child_id = v_t.child_id and for_date = p_date and not is_template for update;
  if v_old is not null then
    if not p_replace then
      raise exception 'CONFLICT: Đã có lịch cho ngày này, xác nhận thay thế?' using errcode = 'P0001';
    end if;
    delete from public.schedules where id = v_old;
  end if;

  insert into public.schedules (child_id, title, is_template, for_date)
  values (v_t.child_id, v_t.title, false, p_date) returning id into v_new;

  -- items referencing tasks that are no longer approved are skipped by design
  insert into public.schedule_items (schedule_id, position, kind, icon_key, label, task_id, at_time)
  select v_new, row_number() over (order by i.position) - 1, i.kind, i.icon_key, i.label, i.task_id, i.at_time
    from public.schedule_items i
    left join public.tasks t on t.id = i.task_id
   where i.schedule_id = p_template and (i.task_id is null or t.status = 'approved');

  return jsonb_build_object('id', v_new, 'revision', 1);
end $$;

-- ===================================================================
-- Tasks & stories (manual save, archive). Saving approved content returns it to draft.
-- ===================================================================

create or replace function public.save_task(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_id     uuid := nullif(p ->> 'id', '')::uuid;
  v_child  uuid := (p ->> 'child_id')::uuid;
  v_steps  jsonb := coalesce(p -> 'steps', '[]'::jsonb);
  v_cur    public.tasks%rowtype;
  v_rev    int;
begin
  perform public.assert_my_child(v_child);
  if jsonb_array_length(v_steps) not between 1 and 20 then
    raise exception 'INVALID_INPUT: Việc cần 1–20 bước' using errcode = 'P0001';
  end if;

  if v_id is null then
    insert into public.tasks (child_id, title, note, prompt_level, source, status, flags)
    values (v_child, p ->> 'title', nullif(p ->> 'note', ''), coalesce(p ->> 'prompt_level', 'full'), 'manual', 'draft',
            coalesce(p -> 'flags', '[]'::jsonb))
    returning id, revision into v_id, v_rev;
  else
    select * into v_cur from public.tasks where id = v_id for update;
    if not found or v_cur.child_id <> v_child then
      raise exception 'NOT_OWNER: Không tìm thấy việc' using errcode = 'P0001';
    end if;
    if v_cur.revision <> (p ->> 'revision')::int then
      raise exception 'CONFLICT: Việc đã được sửa ở nơi khác' using errcode = 'P0001';
    end if;
    update public.tasks
       set title = p ->> 'title', note = nullif(p ->> 'note', ''), prompt_level = coalesce(p ->> 'prompt_level', prompt_level),
           flags = coalesce(p -> 'flags', '[]'::jsonb), status = 'draft', approved_at = null,
           revision = revision + 1, updated_at = now()
     where id = v_id
    returning revision into v_rev;
    delete from public.task_steps where task_id = v_id;
  end if;

  insert into public.task_steps (task_id, position, text, icon_key)
  select v_id, (e.ord - 1)::int, btrim(e.val ->> 'text'), coalesce(e.val ->> 'icon_key', 'placeholder')
    from jsonb_array_elements(v_steps) with ordinality as e(val, ord);

  return jsonb_build_object('id', v_id, 'revision', v_rev, 'status', 'draft');
end $$;

create or replace function public.save_story(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_id     uuid := nullif(p ->> 'id', '')::uuid;
  v_child  uuid := (p ->> 'child_id')::uuid;
  v_pages  jsonb := coalesce(p -> 'pages', '[]'::jsonb);
  v_qs     jsonb := coalesce(p -> 'questions', '[]'::jsonb);
  v_cur    public.stories%rowtype;
  v_rev    int;
begin
  perform public.assert_my_child(v_child);
  if jsonb_array_length(v_pages) not between 1 and 20 or jsonb_array_length(v_qs) > 5 then
    raise exception 'INVALID_INPUT: Truyện cần 1–20 trang và tối đa 5 câu hỏi' using errcode = 'P0001';
  end if;

  if v_id is null then
    insert into public.stories (child_id, title, situation, target_behavior, place, source, status, flags)
    values (v_child, p ->> 'title', coalesce(p ->> 'situation', ''), coalesce(p ->> 'target_behavior', ''),
            nullif(p ->> 'place', ''), 'manual', 'draft', coalesce(p -> 'flags', '[]'::jsonb))
    returning id, revision into v_id, v_rev;
  else
    select * into v_cur from public.stories where id = v_id for update;
    if not found or v_cur.child_id <> v_child then
      raise exception 'NOT_OWNER: Không tìm thấy truyện' using errcode = 'P0001';
    end if;
    if v_cur.revision <> (p ->> 'revision')::int then
      raise exception 'CONFLICT: Truyện đã được sửa ở nơi khác' using errcode = 'P0001';
    end if;
    update public.stories
       set title = p ->> 'title', situation = coalesce(p ->> 'situation', situation),
           target_behavior = coalesce(p ->> 'target_behavior', target_behavior), place = nullif(p ->> 'place', ''),
           flags = coalesce(p -> 'flags', '[]'::jsonb), status = 'draft', approved_at = null,
           revision = revision + 1, updated_at = now()
     where id = v_id
    returning revision into v_rev;
    delete from public.story_pages where story_id = v_id;
    delete from public.story_questions where story_id = v_id;
  end if;

  insert into public.story_pages (story_id, position, text, icon_key)
  select v_id, (e.ord - 1)::int, btrim(e.val ->> 'text'), coalesce(e.val ->> 'icon_key', 'placeholder')
    from jsonb_array_elements(v_pages) with ordinality as e(val, ord);

  insert into public.story_questions (story_id, position, prompt, options, correct_index)
  select v_id, (e.ord - 1)::int, e.val ->> 'prompt', e.val -> 'options', (e.val ->> 'correct_index')::int
    from jsonb_array_elements(v_qs) with ordinality as e(val, ord);

  return jsonb_build_object('id', v_id, 'revision', v_rev, 'status', 'draft');
end $$;

create or replace function public.archive_content(p_kind text, p_id uuid, p_revision int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_child uuid;
  v_rev   int;
begin
  if p_kind = 'task' then
    select child_id, revision into v_child, v_rev from public.tasks where id = p_id for update;
  elsif p_kind = 'story' then
    select child_id, revision into v_child, v_rev from public.stories where id = p_id for update;
  else
    raise exception 'INVALID_INPUT: kind' using errcode = 'P0001';
  end if;
  if v_child is null then
    raise exception 'NOT_OWNER: Không tìm thấy nội dung' using errcode = 'P0001';
  end if;
  perform public.assert_my_child(v_child);
  if v_rev <> p_revision then
    raise exception 'CONFLICT: Nội dung đã được sửa ở nơi khác' using errcode = 'P0001';
  end if;
  if p_kind = 'task' then
    update public.tasks set status = 'archived', approved_at = null, revision = revision + 1, updated_at = now()
     where id = p_id returning revision into v_rev;
  else
    update public.stories set status = 'archived', approved_at = null, revision = revision + 1, updated_at = now()
     where id = p_id returning revision into v_rev;
  end if;
  return jsonb_build_object('id', p_id, 'revision', v_rev, 'status', 'archived');
end $$;

-- ===================================================================
-- Service-role helpers used by Edge Functions (never callable by clients)
-- ===================================================================

create or replace function public.consume_ai_quota(p_parent uuid, p_limit int default 20) returns int
language plpgsql security definer set search_path = '' as $$
declare
  v_count int;
begin
  insert into public.ai_usage as u (parent_id, day, count)
  values (p_parent, public.app_today(), 1)
  on conflict (parent_id, day) do update set count = u.count + 1 where u.count < p_limit
  returning count into v_count;
  if v_count is null then
    raise exception 'RATE_LIMIT: Bạn đã dùng hết % lượt AI hôm nay', p_limit using errcode = 'P0001';
  end if;
  return p_limit - v_count; -- remaining
end $$;

create or replace function public.refund_ai_quota(p_parent uuid) returns void
language sql security definer set search_path = '' as $$
  update public.ai_usage set count = greatest(count - 1, 0) where parent_id = p_parent and day = public.app_today();
$$;

create or replace function public.save_task_draft(p_parent uuid, p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_id    uuid := nullif(p ->> 'task_id', '')::uuid;
  v_child uuid := (p ->> 'child_id')::uuid;
  v_rev   int;
begin
  if not exists (select 1 from public.children where id = v_child and parent_id = p_parent) then
    raise exception 'NOT_OWNER: Không có quyền với hồ sơ này' using errcode = 'P0001';
  end if;
  if v_id is null then
    insert into public.tasks (child_id, title, note, source, status, flags)
    values (v_child, p ->> 'title', nullif(p ->> 'note', ''), 'ai', 'draft', p -> 'flags')
    returning id, revision into v_id, v_rev;
  else
    update public.tasks
       set title = p ->> 'title', note = nullif(p ->> 'note', ''), source = 'ai', status = 'draft', approved_at = null,
           flags = p -> 'flags', revision = revision + 1, updated_at = now()
     where id = v_id and child_id = v_child and status <> 'archived'
    returning revision into v_rev;
    if not found then
      raise exception 'NOT_OWNER: Không tìm thấy bản nháp' using errcode = 'P0001';
    end if;
    delete from public.task_steps where task_id = v_id;
  end if;
  insert into public.task_steps (task_id, position, text, icon_key)
  select v_id, (e.ord - 1)::int, e.val ->> 'text', e.val ->> 'icon_key'
    from jsonb_array_elements(p -> 'steps') with ordinality as e(val, ord);
  return jsonb_build_object('id', v_id, 'revision', v_rev);
end $$;

create or replace function public.save_story_draft(p_parent uuid, p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_id    uuid := nullif(p ->> 'story_id', '')::uuid;
  v_child uuid := (p ->> 'child_id')::uuid;
  v_rev   int;
begin
  if not exists (select 1 from public.children where id = v_child and parent_id = p_parent) then
    raise exception 'NOT_OWNER: Không có quyền với hồ sơ này' using errcode = 'P0001';
  end if;
  if v_id is null then
    insert into public.stories (child_id, title, situation, target_behavior, place, source, status, flags)
    values (v_child, p ->> 'title', p ->> 'situation', p ->> 'target_behavior', nullif(p ->> 'place', ''), 'ai', 'draft', p -> 'flags')
    returning id, revision into v_id, v_rev;
  else
    update public.stories
       set title = p ->> 'title', situation = p ->> 'situation', target_behavior = p ->> 'target_behavior',
           place = nullif(p ->> 'place', ''), source = 'ai', status = 'draft', approved_at = null,
           flags = p -> 'flags', revision = revision + 1, updated_at = now()
     where id = v_id and child_id = v_child and status <> 'archived'
    returning revision into v_rev;
    if not found then
      raise exception 'NOT_OWNER: Không tìm thấy bản nháp' using errcode = 'P0001';
    end if;
    delete from public.story_pages where story_id = v_id;
    delete from public.story_questions where story_id = v_id;
  end if;
  insert into public.story_pages (story_id, position, text, icon_key)
  select v_id, (e.ord - 1)::int, e.val ->> 'text', e.val ->> 'icon_key'
    from jsonb_array_elements(p -> 'pages') with ordinality as e(val, ord);
  insert into public.story_questions (story_id, position, prompt, options, correct_index)
  select v_id, (e.ord - 1)::int, e.val ->> 'prompt', e.val -> 'options', (e.val ->> 'correct_index')::int
    from jsonb_array_elements(p -> 'questions') with ordinality as e(val, ord);
  return jsonb_build_object('id', v_id, 'revision', v_rev);
end $$;

-- Only approve-content calls this, after re-running the approval rules on the stored content.
create or replace function public.approve_content_internal(p_parent uuid, p_kind text, p_id uuid, p_revision int, p_flags jsonb)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_child  uuid;
  v_rev    int;
  v_status text;
  v_at     timestamptz := now();
begin
  if p_kind = 'task' then
    select child_id, revision, status into v_child, v_rev, v_status from public.tasks where id = p_id for update;
  else
    select child_id, revision, status into v_child, v_rev, v_status from public.stories where id = p_id for update;
  end if;
  if v_child is null or not exists (select 1 from public.children where id = v_child and parent_id = p_parent) then
    raise exception 'NOT_OWNER: Không tìm thấy nội dung' using errcode = 'P0001';
  end if;
  if v_rev <> p_revision then
    raise exception 'CONFLICT: Nội dung đã thay đổi, hãy kiểm tra lại' using errcode = 'P0001';
  end if;
  if v_status = 'archived' then
    raise exception 'REVIEW_REQUIRED: Nội dung đã lưu trữ' using errcode = 'P0001';
  end if;
  if p_kind = 'task' then
    update public.tasks set status = 'approved', approved_at = v_at, flags = p_flags, updated_at = v_at where id = p_id;
  else
    update public.stories set status = 'approved', approved_at = v_at, flags = p_flags, updated_at = v_at where id = p_id;
  end if;
  return jsonb_build_object('id', p_id, 'revision', v_rev, 'status', 'approved', 'approved_at', v_at);
end $$;

-- ===================================================================
-- Child content snapshot (Child Mode never sees drafts, templates or the journal)
-- ===================================================================

create or replace function public.get_child_content(p_child uuid, p_date date default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_date date := coalesce(p_date, public.app_today());
  v_out  jsonb;
begin
  perform public.assert_my_child(p_child);

  select jsonb_build_object(
    'child', (select to_jsonb(c) from public.children c where c.id = p_child),
    'today', (
      select to_jsonb(s) || jsonb_build_object('items', coalesce((
        select jsonb_agg(to_jsonb(i) || jsonb_build_object('available', i.task_id is null or t.status = 'approved')
                         order by i.position)
          from public.schedule_items i left join public.tasks t on t.id = i.task_id
         where i.schedule_id = s.id), '[]'::jsonb))
        from public.schedules s
       where s.child_id = p_child and s.for_date = v_date and not s.is_template),
    'tasks', coalesce((
      select jsonb_agg(to_jsonb(t) || jsonb_build_object('steps', coalesce((
               select jsonb_agg(to_jsonb(st) order by st.position) from public.task_steps st where st.task_id = t.id),
               '[]'::jsonb)))
        from public.tasks t where t.child_id = p_child and t.status = 'approved'), '[]'::jsonb),
    'stories', coalesce((
      select jsonb_agg(to_jsonb(s) || jsonb_build_object(
               'pages', coalesce((select jsonb_agg(to_jsonb(pg) order by pg.position) from public.story_pages pg where pg.story_id = s.id), '[]'::jsonb),
               'questions', coalesce((select jsonb_agg(to_jsonb(q) order by q.position) from public.story_questions q where q.story_id = s.id), '[]'::jsonb),
               'reminder_today', exists (select 1 from public.story_reminders r
                                          where r.story_id = s.id
                                            and (r.event_at at time zone 'Asia/Ho_Chi_Minh')::date = v_date)))
        from public.stories s where s.child_id = p_child and s.status = 'approved'), '[]'::jsonb),
    'completed_today', coalesce((
      select jsonb_agg(jsonb_build_object('id', l.id, 'schedule_item_id', l.schedule_item_id, 'task_id', l.task_id))
        from public.activity_logs l where l.child_id = p_child and l.for_date = v_date), '[]'::jsonb),
    'generated_at', now()
  ) into v_out;

  -- never leak draft fields into the child cache
  return jsonb_set(v_out, '{child}', (v_out -> 'child') - 'parent_id');
end $$;

-- ===================================================================
-- Journal & logs (idempotent by client UUID; same UUID + same payload = ACK)
-- ===================================================================

create or replace function public.upsert_observation(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_id   uuid := (p ->> 'id')::uuid;
  v_new  timestamptz := (p ->> 'updated_at')::timestamptz;
  v_cur  public.observations%rowtype;
begin
  perform public.assert_my_child((p ->> 'child_id')::uuid);
  if v_new > now() + interval '5 minutes' then
    raise exception 'INVALID_INPUT: Thời gian thiết bị không hợp lệ' using errcode = 'P0001';
  end if;
  select * into v_cur from public.observations where id = v_id for update;
  if found then
    if v_cur.child_id <> (p ->> 'child_id')::uuid then
      raise exception 'NOT_OWNER: Không tìm thấy ghi chép' using errcode = 'P0001';
    end if;
    if v_new <= v_cur.updated_at then -- server wins on ties (report §4.7.2)
      return jsonb_build_object('status', 'stale', 'row', to_jsonb(v_cur));
    end if;
    update public.observations
       set occurred_at = (p ->> 'occurred_at')::timestamptz, place = nullif(p ->> 'place', ''), what = p ->> 'what',
           before_text = nullif(p ->> 'before_text', ''), after_text = nullif(p ->> 'after_text', ''),
           intensity = nullif(p ->> 'intensity', ''), updated_at = v_new, deleted = coalesce((p ->> 'deleted')::boolean, false)
     where id = v_id returning * into v_cur;
  else
    insert into public.observations (id, child_id, occurred_at, place, what, before_text, after_text, intensity, updated_at, deleted)
    values (v_id, (p ->> 'child_id')::uuid, (p ->> 'occurred_at')::timestamptz, nullif(p ->> 'place', ''), p ->> 'what',
            nullif(p ->> 'before_text', ''), nullif(p ->> 'after_text', ''), nullif(p ->> 'intensity', ''), v_new,
            coalesce((p ->> 'deleted')::boolean, false))
    returning * into v_cur;
  end if;
  return jsonb_build_object('status', 'applied', 'row', to_jsonb(v_cur));
end $$;

create or replace function public.record_activity_log(p jsonb) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_child uuid := (p ->> 'child_id')::uuid;
  v_item  uuid := nullif(p ->> 'schedule_item_id', '')::uuid;
  v_task  uuid := nullif(p ->> 'task_id', '')::uuid;
  v_cur   public.activity_logs%rowtype;
begin
  perform public.assert_my_child(v_child);
  if v_item is null and v_task is null then
    raise exception 'INVALID_INPUT: Thiếu mục lịch hoặc việc' using errcode = 'P0001';
  end if;
  -- references that still exist must belong to the same child; deleted ones are stored as NULL
  if v_item is not null and not exists (select 1 from public.schedule_items i join public.schedules s on s.id = i.schedule_id
                                         where i.id = v_item and s.child_id = v_child) then
    if exists (select 1 from public.schedule_items where id = v_item) then
      raise exception 'NOT_OWNER: Mục lịch không thuộc hồ sơ' using errcode = 'P0001';
    end if;
    v_item := null;
  end if;
  if v_task is not null and not exists (select 1 from public.tasks where id = v_task and child_id = v_child) then
    if exists (select 1 from public.tasks where id = v_task) then
      raise exception 'NOT_OWNER: Việc không thuộc hồ sơ' using errcode = 'P0001';
    end if;
    v_task := null;
  end if;

  insert into public.activity_logs (id, child_id, schedule_item_id, task_id, completed_at, for_date, item_label_snapshot)
  values ((p ->> 'id')::uuid, v_child, v_item, v_task, (p ->> 'completed_at')::timestamptz, (p ->> 'for_date')::date,
          p ->> 'item_label_snapshot')
  on conflict (id) do nothing;
  if not found then
    select * into v_cur from public.activity_logs where id = (p ->> 'id')::uuid;
    if v_cur.child_id <> v_child or v_cur.for_date <> (p ->> 'for_date')::date
       or v_cur.completed_at <> (p ->> 'completed_at')::timestamptz then
      raise exception 'CONFLICT: Mã thao tác đã dùng cho dữ liệu khác' using errcode = 'P0001';
    end if;
  end if;
  return 'ACK';
end $$;

create or replace function public.record_story_read(p jsonb) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_child uuid := (p ->> 'child_id')::uuid;
  v_story uuid := nullif(p ->> 'story_id', '')::uuid;
  v_cur   public.story_reads%rowtype;
begin
  perform public.assert_my_child(v_child);
  if v_story is not null and not exists (select 1 from public.stories where id = v_story and child_id = v_child) then
    if exists (select 1 from public.stories where id = v_story) then
      raise exception 'NOT_OWNER: Truyện không thuộc hồ sơ' using errcode = 'P0001';
    end if;
    v_story := null;
  end if;
  insert into public.story_reads (id, child_id, story_id, pages_viewed, answers, read_at, story_title_snapshot)
  values ((p ->> 'id')::uuid, v_child, v_story, (p ->> 'pages_viewed')::int, coalesce(p -> 'answers', '[]'::jsonb),
          (p ->> 'read_at')::timestamptz, p ->> 'story_title_snapshot')
  on conflict (id) do nothing;
  if not found then
    select * into v_cur from public.story_reads where id = (p ->> 'id')::uuid;
    if v_cur.child_id <> v_child or v_cur.read_at <> (p ->> 'read_at')::timestamptz then
      raise exception 'CONFLICT: Mã thao tác đã dùng cho dữ liệu khác' using errcode = 'P0001';
    end if;
  end if;
  return 'ACK';
end $$;

create or replace function public.record_checkin(p jsonb) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_child uuid := (p ->> 'child_id')::uuid;
  v_cur   public.checkins%rowtype;
begin
  perform public.assert_my_child(v_child);
  insert into public.checkins (id, child_id, kind, value, created_at)
  values ((p ->> 'id')::uuid, v_child, p ->> 'kind', p ->> 'value', (p ->> 'created_at')::timestamptz)
  on conflict (id) do nothing;
  if not found then
    select * into v_cur from public.checkins where id = (p ->> 'id')::uuid;
    if v_cur.child_id <> v_child or v_cur.value <> p ->> 'value' then
      raise exception 'CONFLICT: Mã thao tác đã dùng cho dữ liệu khác' using errcode = 'P0001';
    end if;
  end if;
  return 'ACK';
end $$;

-- ===================================================================
-- Week stats & quota (read-only)
-- ===================================================================

create or replace function public.get_week_stats(p_child uuid, p_week_start date) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_end date := p_week_start + 7;
begin
  perform public.assert_my_child(p_child);
  return jsonb_build_object(
    'week_start', p_week_start,
    'by_day', (
      select jsonb_agg(jsonb_build_object('date', d::date, 'observations', (
               select count(*) from public.observations o
                where o.child_id = p_child and not o.deleted
                  and (o.occurred_at at time zone 'Asia/Ho_Chi_Minh')::date = d::date)) order by d)
        from generate_series(p_week_start, p_week_start + 6, interval '1 day') d),
    'by_slot', (
      select jsonb_build_object(
               'morning',   count(*) filter (where h >= 5 and h < 11),
               'noon',      count(*) filter (where h >= 11 and h < 14),
               'afternoon', count(*) filter (where h >= 14 and h < 18),
               'evening',   count(*) filter (where h >= 18 or h < 5))
        from (select extract(hour from (o.occurred_at at time zone 'Asia/Ho_Chi_Minh'))::int as h
                from public.observations o
               where o.child_id = p_child and not o.deleted
                 and (o.occurred_at at time zone 'Asia/Ho_Chi_Minh')::date >= p_week_start
                 and (o.occurred_at at time zone 'Asia/Ho_Chi_Minh')::date < v_end) x),
    'schedules_completed_days', (
      select count(*) from public.schedules s
       where s.child_id = p_child and not s.is_template and s.for_date >= p_week_start and s.for_date < v_end
         and not exists (select 1 from public.schedule_items i where i.schedule_id = s.id
                           and not exists (select 1 from public.activity_logs l where l.schedule_item_id = i.id))),
    'tasks_completed', (
      select count(*) from public.activity_logs l
       where l.child_id = p_child and l.task_id is not null and l.for_date >= p_week_start and l.for_date < v_end),
    'story_reads', (
      select count(*) from public.story_reads r
       where r.child_id = p_child and (r.read_at at time zone 'Asia/Ho_Chi_Minh')::date >= p_week_start
         and (r.read_at at time zone 'Asia/Ho_Chi_Minh')::date < v_end)
  );
end $$;

create or replace function public.get_my_quota() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('used', coalesce(u.count, 0), 'limit', 20, 'remaining', 20 - coalesce(u.count, 0))
    from (select 1) one
    left join public.ai_usage u on u.parent_id = auth.uid() and u.day = public.app_today();
$$;

-- ===================================================================
-- Privileges: Supabase grants EXECUTE to anon/authenticated by default — tighten it.
-- ===================================================================

revoke execute on all functions in schema public from public, anon;

grant execute on function
  public.is_my_child(uuid), public.app_today(),
  public.save_schedule(jsonb), public.apply_schedule_template(uuid, date, boolean),
  public.save_task(jsonb), public.save_story(jsonb), public.archive_content(text, uuid, int),
  public.get_child_content(uuid, date), public.upsert_observation(jsonb),
  public.record_activity_log(jsonb), public.record_story_read(jsonb), public.record_checkin(jsonb),
  public.get_week_stats(uuid, date), public.get_my_quota()
to authenticated;

revoke execute on function
  public.consume_ai_quota(uuid, int), public.refund_ai_quota(uuid),
  public.save_task_draft(uuid, jsonb), public.save_story_draft(uuid, jsonb),
  public.approve_content_internal(uuid, text, uuid, int, jsonb),
  public.assert_my_child(uuid), public.handle_new_user(), public.enforce_max_children(),
  public.check_schedule_item_task(), public.touch_updated_at()
from authenticated;

grant execute on function
  public.consume_ai_quota(uuid, int), public.refund_ai_quota(uuid),
  public.save_task_draft(uuid, jsonb), public.save_story_draft(uuid, jsonb),
  public.approve_content_internal(uuid, text, uuid, int, jsonb)
to service_role;
