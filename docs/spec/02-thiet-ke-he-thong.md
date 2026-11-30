# Emotion Buddy — 02. Thiết kế hệ thống

Phiên bản 1.0 — 11/11/2026. Tham chiếu: `01-yeu-cau.md`, `tech-stack.md`. Sơ đồ viết bằng Mermaid; xuất ảnh bằng `mmdc`.

---

## 1. Kiến trúc 3 lớp

| Lớp | Thành phần | Công nghệ |
|---|---|---|
| **Presentation** | Hai nhánh màn hình: **phụ huynh** (tab, cần đăng nhập, phần lớn cần mạng) và **chế độ trẻ** (stack toàn màn hình, chỉ đọc dữ liệu trên máy); component UI; design tokens | Expo Router, React Native, Reanimated, Lottie, bottom-sheet |
| **Business Logic** | Hooks nghiệp vụ, store trạng thái (chế độ trẻ, cài đặt giác quan), đồng bộ offline, nhắc lịch, xuất PDF; phía server: Edge Functions (gọi LLM, kiểm tra, lưu nháp) | TanStack Query, Zustand, Zod; Deno |
| **Data** | Repository; SQLite cục bộ; bộ icon đóng gói; Postgres + RLS; LLM API | supabase-js, expo-sqlite; Postgres |

```mermaid
flowchart TB
  subgraph P[Presentation]
    PP[Nhánh phụ huynh: Hôm nay, Thư viện, Nhật ký, Cài đặt, Tạo/duyệt việc & truyện, Tuần]
    PC[Nhánh chế độ trẻ: Trang chính, Lịch trình, Từng bước, Truyện, Check-in, Góc bình tĩnh, Trò chơi]
    CO[Components: Bear, IconTile, StepCard, StoryPage, ReviewChecklist, ParentGate, AiLabel]
  end
  subgraph B[Business Logic]
    H[Query hooks / mutations]
    CM[Zustand: childMode, sensorySettings]
    SY[SyncEngine: tải nội dung đã duyệt + đẩy hàng đợi]
    RM[ReminderService: thông báo cục bộ]
    PDF[PdfExporter]
    EF[Edge Functions: breakdown-task, generate-story, summarize-week]
  end
  subgraph D[Data]
    R[Repositories - supabase-js]
    L[(SQLite: cached_content, pending_actions, local_reminders)]
    IC[[Bộ icon đóng gói + icons.json]]
    PG[(Postgres + RLS)]
    LLM[[LLM API]]
  end
  PP --> H --> R --> PG
  PP --> PDF
  PP --> RM
  PC --> L
  PC --> IC
  PC -->|ghi log| SY
  H --> CM
  PC --> CM
  SY --> L
  SY --> R
  H -->|functions.invoke| EF --> LLM
  EF --> PG
```

**Nguyên tắc tách nhánh:** màn hình chế độ trẻ **không gọi mạng trực tiếp**. Chúng chỉ đọc `cached_content` và icon đóng gói, và ghi log vào `pending_actions`. Vì vậy chế độ trẻ luôn chạy như nhau dù có mạng hay không (NFR-01, NFR-05).

---

## 2. Activity Diagram

### 2.1. Tạo nội dung bằng AI → nháp → duyệt (UC04, UC08, UC09)

Ba lớp xử lý giống luồng AI của Newspulse: **01 Fail-fast tại client → 02 Xử lý ở backend (ẩn API key) → 03 Kết quả & bắt lỗi**. Thêm lớp **04 Phụ huynh duyệt**.

```mermaid
flowchart TD
  A([Phụ huynh nhập yêu cầu: việc hoặc tình huống]) --> V{Đầu vào hợp lệ?}
  V -- Không --> V1[Báo lỗi tại ô nhập] --> A
  V -- Truyện có nhiều hành vi --> V2[Gợi ý tách thành nhiều truyện] --> A
  V -- Có --> B{Có mạng?}
  B -- Không --> X["Báo 'Cần kết nối mạng để dùng AI'"] --> STOP([Dừng])
  B -- Có --> C[Hiện skeleton]
  C --> D[Gọi Edge Function: child_id + nội dung nhập + JWT]
  D --> E{Xác thực JWT, sở hữu child_id, còn hạn mức?}
  E -- Không --> ERR1[Trả lỗi NOT_OWNER / RATE_LIMIT] --> SHOW_ERR
  E -- Có --> F[Lấy tuổi, xưng hô, khả năng đọc, gắn danh sách khoá icon và ràng buộc vào prompt]
  F --> G[Gọi LLM - key trong Supabase Secrets]
  G -- Lỗi / timeout --> REF[Hoàn lại lượt AI] --> ERR2[AI_UNAVAILABLE] --> SHOW_ERR
  G --> H{JSON đúng schema?}
  H -- Không --> H2[Thử lại 1 lần] --> H3{Đúng?}
  H3 -- Không --> REF
  H -- Có --> I[Thay khoá icon lạ bằng icon mặc định, chạy luật kiểm tra → flags]
  H3 -- Có --> I
  I --> J[Lưu nháp status = draft, source = ai, kèm flags - trong 1 giao dịch]
  J --> K[App hiển thị bản xem trước + nhãn AI soạn + checklist duyệt]
  K --> L{Phụ huynh chọn}
  L -- Sửa --> K
  L -- Tạo lại --> D
  L -- Không phù hợp --> FB[Ghi ai_feedback] --> L
  L -- Duyệt --> M[status = approved, approved_at = now]
  M --> N[SyncEngine tải bản đã duyệt xuống SQLite]
  N --> O{Là truyện và có đặt nhắc?}
  O -- Có --> P[ReminderService đặt thông báo cục bộ] --> END([Xong])
  O -- Không --> END
  SHOW_ERR["Báo lỗi + gợi ý 'Tạo thủ công'"] --> STOP
```

### 2.2. Trẻ làm theo lịch trình và từng bước (UC06, UC07)

```mermaid
flowchart TD
  A([Trẻ chạm Lịch trình hôm nay]) --> B[Đọc lịch trình của ngày từ SQLite]
  B --> C{Có lịch hôm nay?}
  C -- Không --> C1["Gấu: 'Hôm nay chưa có lịch, con hỏi bố mẹ nhé'"] --> Z([Về trang chính])
  C -- Có --> D[Nổi bật việc hiện tại, hiện nhỏ việc tiếp theo]
  D --> E{Việc có nhiều bước?}
  E -- Không --> F[Trẻ chạm Xong]
  E -- Có --> G[Mở màn hình bước 1 theo mức gợi ý]
  G --> G1{Mức gợi ý đầy đủ?}
  G1 -- Có --> G2[Hiện nút loa, trẻ chạm thì TTS đọc bước]
  G1 -- Không --> G3[Hiện icon + chữ / chỉ icon]
  G2 --> H[Trẻ chạm Xong]
  G3 --> H
  H --> I{Còn bước?}
  I -- Còn --> G
  I -- Hết --> F
  F --> J[Gấu khen theo cài đặt âm thanh/chuyển động]
  J --> K[Ghi activity_logs vào pending_actions]
  K --> L{Còn việc trong lịch?}
  L -- Còn --> D
  L -- Hết --> M[Màn hình khen hoàn thành, không điểm số] --> Z
```

### 2.3. Vào và thoát chế độ trẻ (UC05)

```mermaid
flowchart TD
  A([Phụ huynh bấm Đưa máy cho bé]) --> B[Chọn hồ sơ bé]
  B --> C[Lưu childMode = active, childId vào bộ nhớ bền]
  C --> D[Áp dụng cài đặt giác quan, bật chặn nút Back]
  D --> E[Trang chính chế độ trẻ]
  E --> F{Sự kiện}
  F -- Trẻ dùng app --> E
  F -- Nút Back hệ thống --> E
  F -- App bị đóng rồi mở lại --> R[Root layout đọc childMode = active] --> E
  F -- Giữ nút khoá --> G{Giữ đủ 3 giây?}
  G -- Chưa --> E
  G -- Đủ --> H[Hiện phép cộng 2 số, tổng ≤ 20]
  H --> I{Nhập đúng?}
  I -- Sai --> H2[Phép tính mới, không âm báo] --> H
  I -- Hủy --> E
  I -- Đúng --> J[childMode = inactive, tắt chặn Back]
  J --> K([Phần phụ huynh])
```

*Lưu ý: `childMode` được lưu bền nên trẻ không thoát được bằng cách đóng app rồi mở lại.*

---

## 3. Sequence Diagram

### 3.1. Tạo câu chuyện xã hội (UC08)

```mermaid
sequenceDiagram
  actor U as Phụ huynh
  participant App
  participant EF as Edge Fn generate-story
  participant DB as Postgres
  participant LLM
  U->>App: Nhập tình huống, hành vi mong muốn, nơi
  App->>App: Zod + kiểm tra "một hành vi" + NetInfo
  App->>EF: POST {child_id, situation, target_behavior, place} + JWT
  EF->>DB: Kiểm tra children.parent_id = auth.uid()
  EF->>DB: rpc consume_ai_quota(limit 20)
  alt Hết hạn mức
    DB-->>EF: exception
    EF-->>App: 429 RATE_LIMIT
  else Còn lượt
    EF->>DB: Lấy nickname, birth_year, pronoun, reading_level
    EF->>LLM: Prompt hệ thống + ràng buộc + danh sách khoá icon
    LLM-->>EF: JSON {title, pages[], questions[]}
    EF->>EF: Zod (thử lại 1 lần nếu sai) → sửa icon lạ → rules.ts → flags
    EF->>DB: rpc save_story_draft(json) - 1 giao dịch
    DB-->>EF: story_id
    EF-->>App: {story, flags, remaining}
  end
  App-->>U: Xem trước + nhãn AI soạn + checklist
  U->>App: Sửa, bấm Duyệt
  App->>DB: update stories set status = approved (RLS)
  App->>App: SyncEngine.pullChild(child_id)
```

Nếu LLM lỗi, quá thời gian hoặc sai schema 2 lần, EF gọi `rpc refund_ai_quota` rồi trả `503 AI_UNAVAILABLE`.

### 3.2. Tóm tắt tuần có cache (UC12)

```mermaid
sequenceDiagram
  actor U as Phụ huynh
  participant App
  participant EF as Edge Fn summarize-week
  participant DB as Postgres
  participant LLM
  U->>App: Bấm AI tóm tắt tuần
  App->>EF: POST {child_id, week_start} + JWT
  EF->>DB: Kiểm tra sở hữu, lấy observations, checkins, activity_logs, story_reads của 7 ngày
  EF->>EF: Đếm quan sát, tính data_hash
  alt < 3 quan sát
    EF-->>App: 422 NOT_ENOUGH_DATA
  else Đã có weekly_summaries cùng data_hash
    DB-->>EF: bản đã lưu
    EF-->>App: {summary, cached: true} (không tính lượt)
  else Cần tạo mới
    EF->>DB: rpc consume_ai_quota
    EF->>EF: Ẩn danh: biệt danh → "bé", gom số liệu theo ngày/khung giờ
    EF->>LLM: Prompt mô tả, cấm chẩn đoán và suy đoán nguyên nhân
    LLM-->>EF: JSON {description, patterns[], suggestions[]}
    EF->>EF: Zod → rules.ts (từ chẩn đoán, khẳng định nguyên nhân) → flags
    EF->>DB: upsert weekly_summaries(child_id, week_start)
    EF-->>App: {summary, cached: false, remaining}
  end
  App-->>U: Tóm tắt + nhãn AI + dòng lưu ý tham khảo
```

### 3.3. Đồng bộ offline (UC13)

```mermaid
sequenceDiagram
  participant C as Màn hình chế độ trẻ
  participant L as SQLite
  participant S as SyncEngine
  participant N as NetInfo
  participant DB as Postgres
  C->>L: insert pending_actions {id uuid, type: activity_log, payload}
  Note over C,L: Trẻ dùng bình thường dù offline
  N-->>S: Có mạng / app trở lại foreground
  S->>L: Lấy pending_actions theo created_at
  loop Từng mục
    S->>DB: upsert theo id (idempotent)
    alt Thành công
      S->>L: Xoá mục
    else Lỗi
      S->>L: attempts += 1, next_retry_at = backoff
    end
  end
  S->>DB: Lấy nội dung đã duyệt có updated_at > last_pulled_at (theo từng bé)
  DB-->>S: schedules, tasks + steps, stories + pages + questions
  S->>L: Ghi đè cached_content, xoá mục archived/đã xoá
  S->>L: last_pulled_at = now()
```

---

## 4. ERD

```mermaid
erDiagram
  profiles ||--o{ children : "có"
  profiles ||--o{ ai_usage : "dùng"
  profiles ||--o{ ai_feedback : "gửi"
  children ||--o{ schedules : "có"
  children ||--o{ tasks : "có"
  children ||--o{ stories : "có"
  children ||--o{ observations : "được ghi"
  children ||--o{ checkins : "tự chọn"
  children ||--o{ activity_logs : ""
  children ||--o{ story_reads : ""
  children ||--o{ weekly_summaries : ""
  schedules ||--o{ schedule_items : "gồm"
  tasks ||--o{ task_steps : "gồm"
  tasks ||--o{ schedule_items : "được dùng trong"
  stories ||--o{ story_pages : "gồm"
  stories ||--o{ story_questions : "gồm"
  stories ||--o{ story_reminders : "nhắc"
  stories ||--o{ story_reads : ""
  tasks ||--o{ activity_logs : ""
  schedule_items ||--o{ activity_logs : ""

  profiles {
    uuid id PK "= auth.users.id"
    text display_name
    timestamptz consented_at
    timestamptz created_at
  }
  children {
    uuid id PK
    uuid parent_id FK
    text nickname "≤ 20 ký tự, không phải tên thật"
    int birth_year
    text pronoun "con | bé | mình | em"
    text reading_level "listen | read"
    text sound_level "off | low | medium"
    text motion_level "off | reduced | normal"
    int font_scale "1 | 2 | 3"
    numeric tts_rate "0.7 – 1.2"
    bool checkin_enabled
    text_arr checkin_options
    int breath_seconds "3 – 6"
    text calm_sound "null = không có"
    timestamptz updated_at
  }
  schedules {
    uuid id PK
    uuid child_id FK
    text title
    bool is_template
    date for_date "null nếu là mẫu"
    timestamptz updated_at
  }
  schedule_items {
    uuid id PK
    uuid schedule_id FK
    int position
    text kind "activity | task"
    text icon_key
    text label "≤ 4 từ"
    uuid task_id FK "chỉ khi kind = task"
    time at_time "tuỳ chọn"
  }
  tasks {
    uuid id PK
    uuid child_id FK
    text title
    text note
    text prompt_level "full | medium | low"
    text source "ai | manual"
    text status "draft | approved | archived"
    jsonb flags
    timestamptz approved_at
    timestamptz updated_at
  }
  task_steps {
    uuid id PK
    uuid task_id FK
    int position
    text text "≤ 8 từ"
    text icon_key
  }
  stories {
    uuid id PK
    uuid child_id FK
    text title
    text situation
    text target_behavior
    text place
    text source "ai | manual"
    text status "draft | approved | archived"
    jsonb flags
    timestamptz approved_at
    timestamptz updated_at
  }
  story_pages {
    uuid id PK
    uuid story_id FK
    int position
    text text "1–2 câu"
    text icon_key
  }
  story_questions {
    uuid id PK
    uuid story_id FK
    int position
    text prompt
    jsonb options "[{icon_key, label}] 2–3 mục"
    int correct_index
  }
  story_reminders {
    uuid id PK
    uuid story_id FK
    timestamptz event_at
    int remind_before_min "15 | 30 | 60"
    text device_id "máy đã đặt thông báo"
  }
  observations {
    uuid id PK "client sinh"
    uuid child_id FK
    timestamptz occurred_at
    text place "home | school | outside | other"
    text what "bắt buộc"
    text before_text
    text after_text
    text intensity "mild | moderate | strong"
    timestamptz updated_at
    bool deleted
  }
  checkins {
    uuid id PK "client sinh"
    uuid child_id FK
    text kind "emotion | body | unknown"
    text value
    timestamptz created_at
  }
  activity_logs {
    uuid id PK "client sinh"
    uuid child_id FK
    uuid schedule_item_id FK
    uuid task_id FK
    timestamptz completed_at
  }
  story_reads {
    uuid id PK "client sinh"
    uuid child_id FK
    uuid story_id FK
    int pages_viewed
    jsonb answers "[{question_id, attempts, correct}]"
    timestamptz read_at
  }
  weekly_summaries {
    uuid id PK
    uuid child_id FK
    date week_start "thứ Hai"
    text data_hash
    jsonb payload "{description, patterns[], suggestions[]}"
    jsonb flags
    timestamptz created_at
  }
  ai_usage {
    uuid parent_id PK
    date day PK
    int count
  }
  ai_feedback {
    bigint id PK
    uuid parent_id FK
    text target_type "task | story | weekly_summary"
    uuid target_id
    text reason "khong_phu_hop | sai_su_that | qua_dai | kho_hieu | khac"
    text note
    timestamptz created_at
  }
```

**Ràng buộc bổ sung (migration):**
- `children`: tối đa 3 bản ghi mỗi `parent_id` (trigger `limit_children`).
- `schedule_items`: `CHECK (kind = 'task') = (task_id IS NOT NULL)`; 2–12 mục mỗi lịch trình kiểm tra phía app.
- `tasks`, `stories`: trigger `before update` khi chuyển sang `approved` → đặt `approved_at`; từ chối nếu `tasks` có < 2 bước, `stories` có < 3 trang.
- `weekly_summaries`: `UNIQUE (child_id, week_start)`.
- Mọi khoá ngoại tới `children` dùng `ON DELETE CASCADE`; xoá `profiles` (FR-03) xoá toàn bộ dữ liệu.
- Bảng log do client sinh `id` (UUID v4) để upsert idempotent khi đồng bộ.

### 4.1. Chính sách RLS

Hàm hỗ trợ `is_my_child(cid uuid)` (`security definer`, `stable`): trả `true` nếu `children.id = cid AND parent_id = auth.uid()`.

| Bảng | SELECT | INSERT / UPDATE / DELETE |
|---|---|---|
| `profiles` | Chỉ của chính mình | Chỉ của chính mình |
| `children` | `parent_id = auth.uid()` | `parent_id = auth.uid()` |
| `schedules`, `tasks`, `stories`, `observations`, `checkins`, `activity_logs`, `story_reads` | `is_my_child(child_id)` | `is_my_child(child_id)` |
| `schedule_items`, `task_steps`, `story_pages`, `story_questions`, `story_reminders` | Bảng cha thuộc bé của mình (`exists … is_my_child(parent.child_id)`) | Như SELECT |
| `weekly_summaries` | `is_my_child(child_id)` | Chỉ service role (`summarize-week`) |
| `ai_usage` | `parent_id = auth.uid()` | Chỉ qua RPC `consume_ai_quota` / `refund_ai_quota` (`security definer`) |
| `ai_feedback` | `parent_id = auth.uid()` | Insert của chính mình |

*Ghi chú:* `tasks`/`stories` do AI tạo được Edge Function insert bằng service role sau khi đã tự kiểm tra sở hữu. Phụ huynh vẫn sửa, duyệt và xoá qua RLS. App không bao giờ có service role key.

---

## 5. Class Diagram (tầng ứng dụng)

```mermaid
classDiagram
  class SupabaseClient
  class ChildRepository {
    +list() Child[]
    +upsert(Child)
    +remove(id)
  }
  class ScheduleRepository {
    +forDate(childId, date) Schedule
    +templates(childId) Schedule[]
    +save(Schedule)
    +applyTemplate(templateId, date)
  }
  class TaskRepository {
    +list(childId, status) Task[]
    +save(Task)
    +approve(id)
    +archive(id)
  }
  class StoryRepository {
    +list(childId, status) Story[]
    +save(Story)
    +approve(id)
    +setReminder(id, eventAt, beforeMin)
  }
  class JournalRepository {
    +addObservation(Observation)
    +week(childId, weekStart) WeekStats
  }
  class AiService {
    +breakdownTask(childId, title, note, taskId?) TaskDraft
    +generateStory(childId, input, storyId?) StoryDraft
    +summarizeWeek(childId, weekStart) WeeklySummary
    +feedback(target, reason, note)
  }
  class OfflineStore {
    +getChildContent(childId) ChildContent
    +putChildContent(childId, ChildContent)
    +enqueue(PendingAction)
    +pending() PendingAction[]
  }
  class SyncEngine {
    +pullChild(childId)
    +pullAll()
    +flush()
  }
  class ReminderService {
    +schedule(storyReminder)
    +cancel(reminderId)
    +resyncOnThisDevice()
  }
  class PdfExporter {
    +schedule(Schedule) uri
    +task(Task) uri
    +story(Story) uri
    +journal(childId, from, to) uri
  }
  class ChildModeStore {
    active
    childId
    +enter(childId)
    +exit()
  }
  class SensorySettings {
    soundLevel
    motionLevel
    fontScale
    ttsRate
  }
  class IconCatalog {
    +search(keywordVi) Icon[]
    +get(key) Icon
  }
  ChildRepository --> SupabaseClient
  ScheduleRepository --> SupabaseClient
  TaskRepository --> SupabaseClient
  StoryRepository --> SupabaseClient
  JournalRepository --> SupabaseClient
  JournalRepository --> OfflineStore
  AiService --> SupabaseClient : functions.invoke
  SyncEngine --> SupabaseClient
  SyncEngine --> OfflineStore
  StoryRepository --> ReminderService
  PdfExporter --> IconCatalog
  ChildModeStore --> SensorySettings
```

**Kiểu dữ liệu chính:**
- `Child`, `Schedule { items: ScheduleItem[] }`, `Task { steps: TaskStep[], promptLevel, status, flags }`, `Story { pages: StoryPage[], questions: StoryQuestion[], status, flags }`.
- `TaskDraft = Task & { flags: Flag[] }`, `StoryDraft = Story & { flags: Flag[] }`.
- `Flag { code: string, severity: 'info' | 'warn', target?: { kind: 'step' | 'page' | 'question', index: number }, message: string }`.
- `WeeklySummary { description, patterns: { text, evidence_ids: uuid[] }[], suggestions: { kind: 'task' | 'story' | 'calm', text, ref_id? }[], flags, cached }` (chi tiết ở `03` §6).
- `ChildContent { child, schedules, tasks, stories }` (chỉ `approved`).
- `PendingAction { id, type: 'activity_log' | 'story_read' | 'observation_upsert' | 'checkin', payload, created_at, attempts, next_retry_at }`.
- `WeekStats { byDay: number[7], bySlot: { morning, noon, afternoon, evening }, completed: { schedules, tasks, stories } }`.

---

## 6. API

### 6.1. Truy vấn trực tiếp qua supabase-js (được RLS bảo vệ)

| Chức năng | Truy vấn |
|---|---|
| Danh sách bé | `children.select('*').order('created_at')` |
| Lịch trình theo ngày | `schedules.select('*, schedule_items(*, tasks(id,title))').eq('child_id', c).eq('for_date', d)` |
| Mẫu lịch trình | `schedules.select(...).eq('child_id', c).eq('is_template', true)` |
| Thư viện việc / truyện | `tasks.select('*, task_steps(*)').eq('child_id', c).in('status', ['draft','approved'])`; tương tự `stories` kèm `story_pages`, `story_questions`, `story_reminders` |
| Duyệt | `tasks.update({status: 'approved'}).eq('id', id)` (trigger kiểm tra số bước) |
| Ghi quan sát | `observations.upsert(obj)` (id do client sinh) |
| Số liệu tuần | RPC `get_week_stats(child_id uuid, week_start date)` → `WeekStats` |
| Tải nội dung cho chế độ trẻ | RPC `get_child_content(child_id uuid, since timestamptz)` → nội dung `approved` + danh sách id đã `archived`/xoá |
| Hạn mức còn lại | `ai_usage.select('count').eq('day', today)` |

### 6.2. Edge Functions

Mọi function: xác thực JWT → Zod đầu vào → kiểm tra `is_my_child` → `consume_ai_quota` → gọi LLM có timeout → Zod đầu ra (thử lại 1 lần) → `rules.ts` → lưu → trả kết quả. Lỗi phía AI thì `refund_ai_quota`.

| Function | Gọi bởi | Input | Output | Ghi chú |
|---|---|---|---|---|
| `breakdown-task` | App (nút "AI gợi ý bước", "Tạo lại") | `{child_id, title ≤ 60, note? ≤ 200, task_id?}` | `{task: TaskDraft, remaining}` | Có `task_id` thì thay các bước của nháp đó; timeout 15s |
| `generate-story` | App (nút "AI soạn truyện", "Tạo lại") | `{child_id, situation ≤ 100, target_behavior ≤ 100, place? ≤ 60, story_id?}` | `{story: StoryDraft, remaining}` | Có `story_id` thì thay nội dung nháp; timeout 20s |
| `summarize-week` | App (nút "AI tóm tắt tuần") | `{child_id, week_start}` | `{summary: WeeklySummary, remaining}` | Cùng `data_hash` thì trả bản cũ, không tính lượt; timeout 20s |

**RPC dùng nội bộ (service role):** `save_task_draft(jsonb)`, `save_story_draft(jsonb)` ghi bản ghi cha và các dòng con trong một giao dịch. `consume_ai_quota(limit int)` tăng `ai_usage` nguyên tử và báo lỗi nếu vượt hạn mức; `refund_ai_quota()` hoàn lại một lượt.

**Định dạng lỗi chung:** `{ "error": { "code": "...", "message": "..." } }`

| Mã | HTTP | Khi nào | App hiển thị |
|---|---|---|---|
| `INVALID_INPUT` | 400 | Sai Zod đầu vào | Lỗi tại ô nhập |
| `UNAUTHORIZED` | 401 | JWT thiếu/hết hạn | Mở đăng nhập |
| `NOT_OWNER` | 403 | `child_id` không thuộc tài khoản | "Không tìm thấy hồ sơ bé" |
| `NOT_ENOUGH_DATA` | 422 | Tóm tắt tuần < 3 quan sát | "Cần ít nhất 3 ghi chép trong tuần" |
| `RATE_LIMIT` | 429 | Hết 20 lượt/ngày | "Bạn đã dùng hết lượt AI hôm nay" + gợi ý tạo thủ công |
| `AI_UNAVAILABLE` | 503 | LLM lỗi/timeout/sai schema 2 lần | "AI đang bận, thử lại sau hoặc tạo thủ công" |

---

## 7. Đồng bộ offline, nhắc lịch và xuất PDF

### 7.1. Dữ liệu trên máy (SQLite)

| Bảng | Cột chính | Nội dung |
|---|---|---|
| `cached_content` | `child_id`, `kind` (`child` / `schedule` / `task` / `story`), `id`, `json`, `updated_at` | Hồ sơ bé, cài đặt giác quan và mọi nội dung **đã duyệt** của các bé |
| `pending_actions` | `id`, `type`, `payload`, `created_at`, `attempts`, `next_retry_at` | Thao tác chờ đẩy lên server |
| `local_reminders` | `reminder_id`, `notification_id`, `fire_at` | Ánh xạ nhắc ↔ thông báo đã đặt trên máy này |
| `sync_state` | `child_id`, `last_pulled_at` | Mốc kéo dữ liệu |

### 7.2. Quy tắc

1. **Kéo (pull):** chạy khi đăng nhập, khi app vào foreground có mạng, sau mỗi lần duyệt/sửa/lưu trữ nội dung, và trước khi vào chế độ trẻ (nếu có mạng). Gọi `get_child_content(child_id, last_pulled_at)`; ghi đè theo `id`; xoá mục đã `archived`/xoá. **Chế độ trẻ không bao giờ chờ pull:** nếu đang pull thì dùng dữ liệu đang có.
2. **Đẩy (push):** `activity_log`, `story_read`, `checkin` chỉ thêm mới; `observation_upsert` ghi đè theo `id` (xoá mềm `deleted = true`). Đẩy theo thứ tự `created_at` khi NetInfo báo có mạng hoặc app vào foreground. Lỗi thì lùi dần (30 giây, 2 phút, 10 phút, 1 giờ). Sau 5 lần lỗi vẫn giữ mục và hiện "N mục chưa đồng bộ" ở Cài đặt.
3. **Xung đột:** ghi sau thắng theo `updated_at` (chỉ áp dụng cho `observations`, vì log chỉ thêm mới). Nội dung việc/truyện/lịch trình chỉ sửa khi online, nên không xung đột.
4. **Phụ huynh offline:** xem được nội dung đã có trong cache và ghi quan sát. Tạo/sửa lịch trình, việc, truyện và các nút AI bị vô hiệu kèm dòng "Cần kết nối mạng".
5. **Đa thiết bị (FR-63):** dữ liệu lưu theo tài khoản; đăng nhập máy khác thì `pullAll()`.
6. **Đăng xuất:** xoá toàn bộ SQLite và huỷ mọi thông báo đã đặt. Không cho đăng xuất khi đang ở chế độ trẻ.

### 7.3. Nhắc đọc truyện (FR-22)

- Phụ huynh đặt `event_at` và `remind_before_min`. App ghi `story_reminders` (kèm `device_id`) và đặt thông báo cục bộ lúc `event_at − remind_before_min` qua `expo-notifications`; lưu `notification_id` vào `local_reminders`.
- Chỉ máy có `device_id` trùng mới đặt thông báo, để tránh nhắc trùng trên nhiều máy. `ReminderService.resyncOnThisDevice()` chạy khi app mở để đặt lại thông báo bị hệ điều hành xoá (ví dụ sau khi khởi động lại máy).
- Xin quyền thông báo lần đầu khi phụ huynh đặt nhắc; từ chối thì vẫn lưu nhắc và truyện được đưa lên đầu thư viện của trẻ trong ngày `event_at`.
- Nhắc đã qua thời điểm thì không đặt.

### 7.4. Xuất PDF (FR-62)

- Thực hiện hoàn toàn trên máy: dựng HTML từ mẫu trong `lib/pdf/`, nhúng icon dưới dạng data URI, `expo-print` → file PDF → `expo-sharing`.
- Nhật ký xuất các trường quan sát và số liệu tuần; **không** kèm tóm tắt AI trừ khi phụ huynh tích chọn. Mọi đoạn AI soạn trong PDF đều ghi nhãn "AI soạn, phụ huynh đã duyệt".

---

## 8. Truy vết yêu cầu → thành phần

| Yêu cầu | Thành phần chính |
|---|---|
| FR-01→03 | Supabase Auth, `profiles`, `children`, `ChildRepository`, trigger `limit_children` |
| FR-10→15 | `IconCatalog`, `schedules`, `schedule_items`, `tasks`, `task_steps`, `activity_logs`, §2.2 |
| FR-20→23 | `stories`, `story_pages`, `story_questions`, `story_reminders`, `story_reads`, `ReminderService`, §7.3 |
| FR-30→33 | `observations`, `checkins`, RPC `get_week_stats`, `JournalRepository` |
| FR-40→44 | Nhánh `(child)`, `ChildModeStore`, `SensorySettings`, §2.3 |
| FR-50→59 | 3 Edge Functions, `rules.ts`, `ai_usage`, `ai_feedback`, §2.1, §3.1–3.2, §6.2 |
| FR-60→63 | `OfflineStore`, `SyncEngine`, RPC `get_child_content`, `PdfExporter`, §7 |
| NFR-01, 05, 06 | Nhánh trẻ chỉ đọc SQLite; `pending_actions` |
| NFR-13→15 | RLS §4.1; key ở Secrets; không có quyền camera/micro/vị trí trong `app.json` |
