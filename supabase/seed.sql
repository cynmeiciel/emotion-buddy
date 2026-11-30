-- Demo data for local development and the demo video (report §7.5.1).
-- Fictional profile only — never seed real children's data.
-- Login: demo@emotionbuddy.test / demo123456

do $$
declare
  v_uid   uuid := '11111111-1111-4111-8111-111111111111';
  v_child uuid := '22222222-2222-4222-8222-222222222222';
  v_brush uuid := '33333333-3333-4333-8333-333333333301';
  v_shirt uuid := '33333333-3333-4333-8333-333333333302';
  v_story uuid := '44444444-4444-4444-8444-444444444401';
  v_tmpl  uuid := '55555555-5555-4555-8555-555555555501';
  v_today uuid := '55555555-5555-4555-8555-555555555502';
  v_monday date := public.app_today() - (extract(isodow from public.app_today())::int - 1);
begin
  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
                          raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
                          confirmation_token, email_change, email_change_token_new, recovery_token)
  values ('00000000-0000-0000-0000-000000000000', v_uid, 'authenticated', 'authenticated', 'demo@emotionbuddy.test',
          extensions.crypt('demo123456', extensions.gen_salt('bf')), now(),
          '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', '');
  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), v_uid, v_uid::text,
          jsonb_build_object('sub', v_uid::text, 'email', 'demo@emotionbuddy.test', 'email_verified', true),
          'email', now(), now(), now());

  update public.profiles set display_name = 'Chị Lan', consented_at = now() where id = v_uid;

  insert into public.children (id, parent_id, nickname, birth_year, pronoun, reading_level, checkin_enabled)
  values (v_child, v_uid, 'Bin', extract(year from now())::int - 6, 'con', 'listen', true);

  -- approved task
  insert into public.tasks (id, child_id, title, source, status, approved_at, flags)
  values (v_brush, v_child, 'Đánh răng', 'ai', 'approved', now(), '[]');
  insert into public.task_steps (task_id, position, text, icon_key) values
    (v_brush, 0, 'Lấy bàn chải', 'toothbrush'),
    (v_brush, 1, 'Bóp kem bằng hạt đậu', 'toothpaste'),
    (v_brush, 2, 'Chải răng hàm trên', 'brush_teeth'),
    (v_brush, 3, 'Chải răng hàm dưới', 'brush_teeth'),
    (v_brush, 4, 'Súc miệng bằng nước', 'rinse_mouth'),
    (v_brush, 5, 'Cất bàn chải vào cốc', 'cup');

  -- AI draft with one warn flag, to demo the review screen
  insert into public.tasks (id, child_id, title, source, status, flags)
  values (v_shirt, v_child, 'Mặc áo đi học', 'ai', 'draft',
          '[{"code":"MULTI_ACTION","severity":"warn","target":{"kind":"step","index":0},"message":"Bước này có thể gồm nhiều hành động, nên tách ra"}]');
  insert into public.task_steps (task_id, position, text, icon_key) values
    (v_shirt, 0, 'Lấy áo và quần', 'shirt'),
    (v_shirt, 1, 'Mặc áo qua đầu', 'shirt'),
    (v_shirt, 2, 'Xỏ tay vào ống tay', 'shirt'),
    (v_shirt, 3, 'Mặc quần', 'pants'),
    (v_shirt, 4, 'Đi tất', 'socks');

  -- template + today's schedule
  insert into public.schedules (id, child_id, title, is_template) values (v_tmpl, v_child, 'Buổi sáng ngày đi học', true);
  insert into public.schedule_items (schedule_id, position, kind, icon_key, label, task_id) values
    (v_tmpl, 0, 'activity', 'toilet', 'Đi vệ sinh', null),
    (v_tmpl, 1, 'task', 'brush_teeth', 'Đánh răng', v_brush),
    (v_tmpl, 2, 'activity', 'breakfast', 'Ăn sáng', null),
    (v_tmpl, 3, 'activity', 'backpack', 'Đeo cặp', null);
  insert into public.schedules (id, child_id, title, for_date) values (v_today, v_child, 'Hôm nay', public.app_today());
  insert into public.schedule_items (schedule_id, position, kind, icon_key, label, task_id, at_time) values
    (v_today, 0, 'activity', 'breakfast', 'Ăn sáng', null, '07:00'),
    (v_today, 1, 'task', 'brush_teeth', 'Đánh răng', v_brush, '07:20'),
    (v_today, 2, 'activity', 'shoes', 'Đi giày', null, '07:30'),
    (v_today, 3, 'activity', 'school', 'Đi học', null, '07:40');

  -- approved social story
  insert into public.stories (id, child_id, title, situation, target_behavior, place, source, status, approved_at)
  values (v_story, v_child, 'Con đi khám răng', 'Đi khám răng lần đầu', 'Ngồi yên trên ghế khi bác sĩ khám',
          'Phòng khám nha khoa', 'ai', 'approved', now());
  insert into public.story_pages (story_id, position, text, icon_key) values
    (v_story, 0, 'Thứ Bảy, con đi khám răng với mẹ.', 'dentist'),
    (v_story, 1, 'Phòng khám có ghế to và đèn sáng.', 'dental_chair'),
    (v_story, 2, 'Bác sĩ muốn xem răng con có khoẻ không.', 'doctor'),
    (v_story, 3, 'Con có thể thử ngồi yên trên ghế. Mẹ ngồi ngay bên cạnh con.', 'sit'),
    (v_story, 4, 'Con có thể nghe tiếng máy kêu nhỏ.', 'listen'),
    (v_story, 5, 'Khám xong, con về nhà với mẹ.', 'home');
  insert into public.story_questions (story_id, position, prompt, options, correct_index) values
    (v_story, 0, 'Khi bác sĩ khám, con làm gì?', '[{"label":"Ngồi yên","icon_key":"sit"},{"label":"Chạy đi","icon_key":"run"}]', 0),
    (v_story, 1, 'Ai ngồi cạnh con?', '[{"label":"Mẹ","icon_key":"mom"},{"label":"Bạn","icon_key":"friend"}]', 0);

  -- observations this week (fictional)
  insert into public.observations (id, child_id, occurred_at, place, what, before_text, after_text, intensity, updated_at) values
    (gen_random_uuid(), v_child, (v_monday + 1) + time '16:30' - interval '7 hours', 'school', 'Bé khóc khi tan học', 'Chờ mẹ ở cổng lâu', 'Mẹ ôm, bé dịu lại', 'moderate', now()),
    (gen_random_uuid(), v_child, (v_monday + 3) + time '16:15' - interval '7 hours', 'school', 'Bé bịt tai, không chịu ra xe', 'Sân trường ồn', 'Đeo tai nghe, bé đi được', 'moderate', now()),
    (gen_random_uuid(), v_child, (v_monday + 2) + time '08:00' - interval '7 hours', 'home', 'Bé tự đánh răng hết các bước', null, 'Bé cười', 'mild', now());
end $$;
