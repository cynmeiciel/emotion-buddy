# Emotion Buddy — instructions for Claude Code

Android app (Expo SDK 58 + Supabase) that helps parents prepare autistic children (≈4–10 y) for daily
routines and new situations: picture schedules, AI task breakdown, AI social stories — **AI drafts,
the parent approves**. Student project, CO3043, 3 people, 8 weeks, 3 MVP phases (GĐ1–GĐ3).

@AGENTS.md

## Source of truth

1. `docs/report/report_mobile_2.pdf` (text: `report_mobile_2.txt`) — the team's final report. **It wins** when it
   disagrees with anything else. Cite sections as "report §4.6.2".
2. `docs/spec/*.md` — the earlier design docs (00–05, tech-stack, CONTEXT). More detail on prompts (03),
   UI tokens/screens (04) and test cases T-01…T-37 (05).
3. Mockups: Claude Design canvas "Emotion Buddy — Mockup GĐ1" (19 screens, linked in docs/spec/CONTEXT.md).

Where the report changed the earlier docs (already implemented here):
- Flag severities are `info | warn | block`; `block` cannot be acknowledged (THREAT_OR_PUNISH is block — confirm with team).
- Approval and account deletion go through Edge Functions `approve-content`, `delete-account`.
- `revision` on schedules/tasks/stories; errors `CONFLICT`, `REVIEW_REQUIRED`, `SAVE_FAILED` added.
- Sync = full snapshot per child (`get_child_content`), not incremental; 6 SQLite tables (report Bảng 46).
- LLM: adapter with **`mock` as default** and `groq` behind config. **No Gemini** (its terms exclude apps
  used by under-18s) and **no automatic provider fallback**. Don't add either.

## Commands

```bash
npm run typecheck      # tsc, strict + noUncheckedIndexedAccess
npm run lint           # expo lint (eslint-config-expo, React Compiler rules)
npm test               # jest-expo: domain rules, approval, mock LLM, secure storage
npm run test:db        # migrations + seed + RLS/RPC smoke test on PGlite (no Docker)
npm run check          # all of the above — run before saying a task is done
npx expo export --platform android   # bundle check (needs .env.local)
cd supabase/functions/<fn> && npx deno@2 check index.ts            # Edge Function types
cd supabase/functions/_shared && npx deno@2 test --allow-env ai.test.ts
supabase start && supabase db reset    # real local stack (Docker) — the authoritative DB test
```

Release APK (local build; JDK 21 + Android SDK live in ~/Android, `android/` and `dist/` are gitignored):

```bash
export JAVA_HOME=~/Android/jdk-21 ANDROID_HOME=~/Android/Sdk
# export the two EXPO_PUBLIC_SUPABASE_* values of the cloud project in the shell: they beat every .env
# file (a .env.local pointing at the local stack otherwise ends up inside the APK)
npx expo prebuild --platform android --no-install
cd android && ./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a,armeabi-v7a
# → android/app/build/outputs/apk/release/app-release.apk (debug-signed; ~57 MB)
```

Cloud project (team): migrations + 5 Edge Functions deployed 2026-12-01 with `supabase db push --remote`
and `supabase functions deploy`; LLM_PROVIDER unset = mock; no seed (no demo account in the cloud).

## Layout

```
src/app/(auth)        P0 sign-in/up, P1 consent
src/app/(parent)      tabs: index=P2 Hôm nay, library=P3, journal=P4, settings=P5;
                      task/[id]=P7, child/[id]=P12, schedule/[id]=P6, observation/[id]=P10,
                      story/new=P8, story/[id]=P9, week=P11
src/app/(child)       index=C1, schedule=C2, task/[id]=C3, stories=C4, story/[id]=C5, checkin=C6, calm=C7, game=C8
src/components        ui.tsx (parent primitives), child/ (ChildFrame, ParentGate, Praise, Bear, ProgressDots, QuietActions, EmotionFace),
                      calm/ (Breathe, Bubbles, SoundButton),
                      review.tsx (AiLabel, FlagNotice, SelfCheck, FeedbackLink), Sheet (RN Modal bottom sheet) used by
                      IconPicker + ExportSheet, PdfPreview (WebView), AppIcon,
                      SortableList (the only importer of react-native-reorderable-list),
                      story/ (StoryPageView, QuestionChoices — shared by C5 and P9 preview; ReminderSection),
                      week/ (WeekBarChart on react-native-gifted-charts, SummaryCard)
src/lib               supabase.ts, secureStorage.ts, errors.ts, db/ (SQLite + OfflineStore), stories.ts + week.ts + feelings.ts + order.ts + calmSounds.ts + observations.ts (pure),
                      iconArt.ts (all icons + bear as SVG) + bearLottie.ts (bear animations, pure),
                      pdf/ (templates.ts pure HTML, build.ts journal loader, exporter.ts print/share/cleanup),
                      sync/syncEngine.ts, reminders.ts, account.ts, device.ts (uuid, TTS)
src/repositories      children, content (schedules/tasks/stories), ai, week
src/stores            session, childMode (persisted in expo-sqlite kv-store)
src/theme/tokens.ts   all colors/type/spacing (+ `art` palette for drawn icons) — no raw hex in screens
src/config/features.ts  per-phase switches; C1 hides tiles of disabled features
supabase/migrations   schema (17 tables), RLS, RPCs
supabase/functions    breakdown-task, generate-story, summarize-week, approve-content, delete-account
supabase/functions/_shared/domain   PURE TS shared by app (alias @shared/*) and Deno: types, constants,
                      schemas (Zod 4), rules.ts, approval.ts, icons.ts, dates.ts, mockLlm.ts
```

## Rules that must not break

- **Child Mode never touches the network** and never shows drafts. It reads `OfflineStore` only.
  Completion writes go through `recordProgressAndEnqueue` (progress + outbox in one transaction).
- **Content writes go through RPCs/Edge Functions**, never `update tasks set status=…` from the client.
  RLS deliberately has no INSERT/UPDATE policies on content tables.
- Approval logic lives in `@shared/approval.ts` and runs **both** in the UI and in `approve-content`.
  Change it in one place.
- AI requests: reserve quota once, at most ONE automatic retry, refund on failure, never auto-retry from
  the client (`queryClient` mutations have `retry: 0`).
- Shared domain files import with explicit `.ts` extensions and only `zod` — they must stay Deno-compatible
  (no React Native, no `process`, no path aliases).
- RPC errors are `RAISE 'CODE: message'` with CODE from `ApiErrorCode`; map with `fromPostgrest` / `fromDbError`.
- Sensory rules (report §5.6.2): nothing plays by itself (TTS only on tap), no flashing, no timers/scores,
  fixed ChildFrame layout (primary button dimmed, never hidden), child touch targets ≥ 64 dp, parent ≥ 48 dp.
- Selected state = `selected` token (soft fill + 2 dp primary border). Solid primary is only for the main action.
- Privacy: no camera/mic/location (blocked in app.json), no real names to the LLM, summarize-week sends no
  nickname. Never log request bodies in Edge Functions.
- Vietnamese UI copy: short, concrete, no medical/diagnostic terms; parent errors say what to do.
- Expo APIs change every SDK: check `https://docs.expo.dev/versions/v58.0.0/` before using one (see AGENTS.md).
  `npx expo install` needs api.expo.dev; if blocked, take versions from `node_modules/expo/bundledNativeModules.json`.

## State of the code (handoff, 2026-11-30)

Done and verified (typecheck, lint, 72 Jest, 3 Deno tests, 27 SQL checks, Android bundle,
`supabase db reset` on the real local stack):
- Backend: full schema/RLS/RPCs, seed (demo@emotionbuddy.test / demo123456), all 5 Edge Functions.
- GĐ1 app: auth + consent, P2, P3, P5, P6, P7 (AI + manual + approval), P12, P10 (offline), C1–C3,
  ParentGate, Praise, SQLite + SyncEngine + reminders service.
- GĐ2 stories: P8, P9 (Xem như bé n/N, Sửa pages+questions, approve, reminders), C4, C5
  (questions, Bỏ qua/Dừng, story_read via outbox); `FEATURES.stories = true`. Story flow smoke-tested
  against `supabase start` + `functions serve` (generate → partial preview refused → CONFLICT on stale
  revision → approve → reminder_today in snapshot → record_story_read idempotent).
- GĐ2 week: P11 (week switcher, stats strip, charts by day/slot, AI summary + SummaryCard with
  evidence + suggestions, unsynced-observation notice); `FEATURES.week = true`. T-22 smoke-tested on
  the local stack (2 obs → NOT_ENOUGH_DATA, 3 → summary −1 quota, again → cached, no quota).
  expo-doctor 20/20 (expo-asset added: peer of expo-audio).

- GĐ3 child screens (FEATURES.checkin/calm/game = true):
  C6 check-in grid from checkin_options → one checkin via the outbox, neutral bear reply;
  C7 Thở cùng gấu (breath_seconds 3–6; motion off → text cue + 1-second-step bar) and Bong bóng
  (slow drift, gentle pop; static when motion off), background sound in the speaker slot, tap to play,
  stops on blur; C8 face ↔ name game (4 rounds, Tiếp dimmed until right, Bỏ qua/Dừng, nothing stored).
  P12 has the check-in switch + options (Chips with ✓), breath rhythm and calm sound.
  assets/sounds/soft-noise.wav is procedural (scripts/gen-soft-noise.py) — no licence question.
  record_checkin smoke-tested on the local stack (ACK, idempotent retry, CONFLICT on other value).
- PDF export (FEATURES.pdf = true): ExportSheet from P3 header and P4; approved schedules/tasks/
  stories and/or the journal by week (1/2/4), AI summary only if ticked (labelled reference-only),
  AI content labelled "AI soạn, phụ huynh đã duyệt", nickname only, no nickname in the file name.
  Xem trước = in-app WebView of the same HTML (the system print preview needs the OS Print service,
  off on the test phone); Chia sẻ = expo-print base64 → our own file in cache/exports → share sheet
  (Expo Go refused moving/sharing the printed file); old exports deleted on the next export and on
  sign-out/account deletion.
- Bear: drawn SVG poses idle/hello/praise; team-made Lottie built from the same geometry
  (bearLottie.ts) plays once per motion_level (off static, reduced praise only, normal hello+praise),
  ends on the static pose; checked frame by frame with lottie-web. Breathing stays in Reanimated.
- Drag-and-drop in P6 (items), P7 (steps) and P9 (pages): hold the grip to reorder (SortableList
  inside SortableScroll), TalkBack Lên/Xuống actions on the grip; rows without ids keep a parallel
  client-key array (applyKeyOrder) so `dirty` stays a content diff.
  reanimated/worklets pinned to the SDK versions (4.7.1 / 0.13.0) — a caret let npm pull 4.8.

Run on a real phone (Vivo iQOO Z9 Turbo, Android 16, Expo Go 58, `adb reverse` to the local stack,
2026-11-30/12-01): P0, P2 (+ apply template, T-03), P6 drag + icon sheet, C1–C8 (T-10 Back + reopen,
T-11 gate, C2/C3 full run, C5 questions, C6 check-in, C7 breathing/bubbles/sound, C8 game), outbox
sync on reopen (T-14), P8 + T-18 at the input, P9 preview/approve/reminders, P11 charts + summary,
PDF preview + share sheet, P12 GĐ3 settings. Fixed on the device:
- Report Bảng 59 libraries replaced: react-native-draggable-flatlist threw in render (gesture-handler 3)
  → react-native-reorderable-list; @gorhom/bottom-sheet never opened on the first present() and then
  held Back → own Sheet on RN Modal. Tell the team (report text still names the old two).
- P0 said "wrong password" for a network failure (authErrorText); disabled secondary/ghost buttons
  looked enabled (ui.tsx); C8 question cut off in the title slot; week chart "1.0" axis + clipped labels
  (chartAxis); reminder time placeholder looked like a value; a local-notification failure reported the
  saved reminder as an error (now 'unavailable', Expo Go rejects notification channels); ParentGate
  could repeat the same sum after a wrong answer.
Not verified yet: local notifications (Expo Go cannot create a channel → needs a development build),
TTS voice, T-13 in airplane mode (not toggled on the owner's phone), T-15 two devices, Groq output.

T-18 (unsafe request): `unsafeRequest` in rules.ts (WORDS.harmfulRequest, narrower than `threat`) stops
the request in P7/P8 at the input and in breakdown-task/generate-story before quota is reserved; mock
refuses on the same list; "doạ"/"dọa" added to `threat`; matching is NFC-normalised. Smoke-tested on
the local stack (INVALID_INPUT, no quota, nothing saved; an everyday request still costs 1). 03 §3.4 synced.

Next (in order — see docs/spec/05 §2.3):
1. Development build (`npx expo run:android` or EAS) to test notifications (T-20), then T-13/T-15.
2. Update report Bảng 59 (drag + sheet libraries) with the team.
3. New icons: draw them in src/lib/iconArt.ts to its style guide (set approved by the team on
   2026-11-30); a test fails if a catalog key has no drawing. icons.ts keys never change.
