-- Row Level Security (report §4.4.5, Bảng 40).
-- Content (schedules/tasks/stories and their children) is READ-only for clients:
-- writes go through SECURITY DEFINER RPCs that check ownership, shape and revision.
-- RLS separates ACCOUNTS; it cannot tell Parent Mode from Child Mode (same session) —
-- get_child_content() and the router are responsible for hiding drafts from the child.

create or replace function public.is_my_child(cid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.children c where c.id = cid and c.parent_id = auth.uid());
$$;

alter table public.profiles          enable row level security;
alter table public.children          enable row level security;
alter table public.schedules         enable row level security;
alter table public.schedule_items    enable row level security;
alter table public.tasks             enable row level security;
alter table public.task_steps        enable row level security;
alter table public.stories           enable row level security;
alter table public.story_pages       enable row level security;
alter table public.story_questions   enable row level security;
alter table public.story_reminders   enable row level security;
alter table public.story_reads       enable row level security;
alter table public.observations      enable row level security;
alter table public.activity_logs     enable row level security;
alter table public.checkins          enable row level security;
alter table public.weekly_summaries  enable row level security;
alter table public.ai_usage          enable row level security;
alter table public.ai_feedback       enable row level security;

-- profiles: own row; deletion only via delete-account Edge Function
create policy profiles_select on public.profiles for select to authenticated using (id = auth.uid());
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- children: full CRUD on own rows (limit enforced by trigger)
create policy children_select on public.children for select to authenticated using (parent_id = auth.uid());
create policy children_insert on public.children for insert to authenticated with check (parent_id = auth.uid());
create policy children_update on public.children for update to authenticated
  using (parent_id = auth.uid()) with check (parent_id = auth.uid());
create policy children_delete on public.children for delete to authenticated using (parent_id = auth.uid());

-- content parents: read own (Parent Mode may read drafts)
create policy schedules_select on public.schedules for select to authenticated using (public.is_my_child(child_id));
create policy tasks_select     on public.tasks     for select to authenticated using (public.is_my_child(child_id));
create policy stories_select   on public.stories   for select to authenticated using (public.is_my_child(child_id));

-- content children: read via parent ownership
create policy schedule_items_select on public.schedule_items for select to authenticated using (
  exists (select 1 from public.schedules s where s.id = schedule_id and public.is_my_child(s.child_id)));
create policy task_steps_select on public.task_steps for select to authenticated using (
  exists (select 1 from public.tasks t where t.id = task_id and public.is_my_child(t.child_id)));
create policy story_pages_select on public.story_pages for select to authenticated using (
  exists (select 1 from public.stories s where s.id = story_id and public.is_my_child(s.child_id)));
create policy story_questions_select on public.story_questions for select to authenticated using (
  exists (select 1 from public.stories s where s.id = story_id and public.is_my_child(s.child_id)));

-- reminders: direct CRUD, checked against story ownership
create policy story_reminders_all on public.story_reminders for all to authenticated
  using (exists (select 1 from public.stories s where s.id = story_id and public.is_my_child(s.child_id)))
  with check (exists (select 1 from public.stories s where s.id = story_id and public.is_my_child(s.child_id)));

-- journal & logs: read own; writes via idempotent RPCs (record_* / upsert_observation)
create policy observations_select  on public.observations  for select to authenticated using (public.is_my_child(child_id));
create policy activity_logs_select on public.activity_logs for select to authenticated using (public.is_my_child(child_id));
create policy story_reads_select   on public.story_reads   for select to authenticated using (public.is_my_child(child_id));
create policy checkins_select      on public.checkins      for select to authenticated using (public.is_my_child(child_id));

-- summaries: read own; only the backend (service role) writes
create policy weekly_summaries_select on public.weekly_summaries for select to authenticated using (public.is_my_child(child_id));

-- AI quota: read own; consume/refund are service-role RPCs
create policy ai_usage_select on public.ai_usage for select to authenticated using (parent_id = auth.uid());

-- AI feedback: own rows; target must belong to the caller
create policy ai_feedback_select on public.ai_feedback for select to authenticated using (parent_id = auth.uid());
create policy ai_feedback_insert on public.ai_feedback for insert to authenticated with check (
  parent_id = auth.uid() and (
    (target_type = 'task' and exists (select 1 from public.tasks t where t.id = target_id and public.is_my_child(t.child_id))) or
    (target_type = 'story' and exists (select 1 from public.stories s where s.id = target_id and public.is_my_child(s.child_id))) or
    (target_type = 'weekly_summary' and exists (select 1 from public.weekly_summaries w where w.id = target_id and public.is_my_child(w.child_id)))
  ));
