# Emotion Buddy — Tài liệu Tech Stack

| | |
|---|---|
| **Dự án** | Emotion Buddy — ứng dụng hỗ trợ phụ huynh chuẩn bị cho trẻ tự kỷ bằng lịch trình bằng hình và câu chuyện xã hội, tích hợp LLM |
| **Nền tảng mục tiêu** | Android 10+; điện thoại và máy tính bảng (dọc); phân phối dạng file APK |
| **Phiên bản tài liệu** | 1.2 — 11/11/2026 |
| **Quy mô** | 3 thành viên, 8 tuần, 3 giai đoạn MVP |
| **Tài liệu liên quan** | `00-tong-quan.md` · `01-yeu-cau.md` · `02-thiet-ke-he-thong.md` · `03-spec-ai.md` · `04-spec-giao-dien.md` · `05-ke-hoach-kiem-thu.md` |

**Thay đổi:**
- 1.2 (11/11/2026): chọn LLM gói miễn phí (§3.3).
- 1.1 (11/11/2026): chốt font Lexend và thư viện biểu đồ react-native-gifted-charts (theo `04` §5); bổ sung route `(child)/stories.tsx`, `(parent)/story/new.tsx`, `(parent)/observation/[id].tsx`.

---

## 1. Tổng quan

Emotion Buddy dùng kiến trúc **client – BaaS** giống Newspulse: ứng dụng React Native (Expo) giao tiếp trực tiếp với Supabase cho dữ liệu và xác thực. Mọi lời gọi LLM đi qua Supabase Edge Functions để **ẩn API key khỏi client**, kiểm soát chi phí và kiểm tra đầu ra trước khi lưu.

Khác Newspulse: **chế độ trẻ chạy hoàn toàn từ dữ liệu trên máy** (SQLite + icon đóng gói), không phụ thuộc mạng; không có RSS, RAG, STT, Realtime, push server, vị trí.

Ba tiêu chí chọn stack:

1. **Một ngôn ngữ xuyên suốt:** TypeScript cho app, Edge Functions và kiểu dữ liệu chung.
2. **Không tự vận hành server:** backend là dịch vụ quản lý sẵn, gói miễn phí đủ cho quy mô môn học.
3. **Build Android từ máy Linux:** build trên cloud bằng EAS.

### Sơ đồ kiến trúc

```
┌─────────────────────────────────────────────────┐
│  App Android (Expo / RN)                        │
│  ┌───────────────────┐  ┌─────────────────────┐ │
│  │ Phần phụ huynh    │  │ Chế độ trẻ (offline)│ │
│  │ tạo · duyệt · nhật│  │ lịch · bước · truyện│ │
│  │ ký · tuần · PDF   │  │ check-in · thư giãn │ │
│  └─────────┬─────────┘  └──────────┬──────────┘ │
│     TanStack Query          SQLite + icon đóng gói
│            │      Hàng đợi đồng bộ │            │
│  TTS (expo-speech) · Thông báo cục bộ · expo-print
└────────────┬────────────────────────────────────┘
             │ HTTPS (supabase-js, JWT)
┌────────────▼──────────────────────────────────┐
│                   Supabase                     │
│  ┌───────────┐ ┌──────┐ ┌─────────────────────┐│
│  │ Postgres  │ │ Auth │ │ Edge Functions      ││
│  │ + RLS     │ │      │ │ breakdown-task      ││
│  │           │ │      │ │ generate-story      ││
│  │           │ │      │ │ summarize-week      ││
│  └───────────┘ └──────┘ └─────────┬───────────┘│
└───────────────────────────────────┼────────────┘
                                    ▼
                         LLM API (key phía server)

EAS Build ──► file APK ──► cài trực tiếp lên máy Android
```

---

## 2. Nguồn nội dung

| Loại | Nguồn | Ghi chú |
|---|---|---|
| Icon / ký hiệu | Bộ icon đóng gói trong app (khoảng 150–250 icon), mỗi icon có khoá (`brush_teeth`) và từ khoá tiếng Việt | Ứng viên: **ARASAAC** (bộ ký hiệu cho giao tiếp bổ trợ). Giấy phép theo hiểu biết của nhóm là CC BY-NC-SA — **cần kiểm tra lại trước khi chốt**, ghi nguồn trong màn hình Giới thiệu. Phương án dự phòng: bộ icon mã nguồn mở khác hoặc tự vẽ |
| Hoạt hình gấu | File Lottie (JSON) nhóm tự làm hoặc lấy nguồn có giấy phép phù hợp | 4–6 trạng thái: chào, chờ, khen, thở vào, thở ra, lắng nghe |
| Âm thanh nền góc thư giãn | 3–5 file âm thanh nhẹ có giấy phép mở | Không tự phát |
| Nội dung AI | LLM soạn nháp; phụ huynh duyệt | Bước, truyện, câu hỏi, tóm tắt tuần |
| Dữ liệu mẫu demo | `seed.sql`: 2 hồ sơ bé, 3 lịch trình mẫu, 6 việc, 5 truyện, 20 quan sát | Dùng khi demo không có mạng hoặc hết credit AI |

---

## 3. Tech stack theo tầng

### 3.1. Ứng dụng mobile

| Hạng mục | Công nghệ | Vai trò |
|---|---|---|
| Framework | **Expo SDK (bản ổn định mới nhất) + React Native** | Nền tảng ứng dụng |
| Ngôn ngữ | **TypeScript** (strict) | Dùng chung type với backend |
| Điều hướng | **Expo Router** | Hai nhánh: `(parent)` dạng tab và `(child)` dạng stack toàn màn hình |
| Truy vấn dữ liệu | **@supabase/supabase-js** + **TanStack Query** | API, cache phía phụ huynh |
| State cục bộ | **Zustand** | Hồ sơ bé đang dùng, trạng thái chế độ trẻ, cài đặt giác quan |
| Lưu phiên | **expo-secure-store** | Token mã hoá |
| Offline | **expo-sqlite**, **@react-native-community/netinfo** | Nội dung đã duyệt, hàng đợi thao tác |
| Hoạt hình | **lottie-react-native**, **react-native-reanimated** | Gấu, bong bóng, nhịp thở; tắt được theo cài đặt chuyển động |
| Icon | **react-native-svg** (hoặc PNG qua **expo-image**) | Hiển thị bộ icon đóng gói |
| Đọc to (TTS) | **expo-speech** | Giọng tiếng Việt của thiết bị, chỉnh tốc độ |
| Âm thanh | **expo-audio** | Âm khen, âm thanh nền góc thư giãn |
| Thông báo | **expo-notifications** (lịch cục bộ) | Nhắc đọc truyện trước tình huống; không cần push server |
| Xuất PDF | **expo-print** + **expo-sharing** | Tạo PDF từ HTML, mở share sheet |
| Khoá chế độ trẻ | `BackHandler` (React Native) | Chặn nút Back trong chế độ trẻ |
| UI phụ huynh | **@gorhom/bottom-sheet**, **react-native-draggable-flatlist** | Sheet chọn icon, kéo thả sắp lịch trình |
| Biểu đồ | **react-native-gifted-charts** + `expo-linear-gradient` (dùng chung `react-native-svg`) | Màn hình tuần (2 biểu đồ cột) |
| Kiểm tra dữ liệu | **Zod** | Dữ liệu API và AI |
| Font | **expo-font** + **@expo-google-fonts/lexend** (Lexend, OFL, có bộ ký tự tiếng Việt) | Nhúng sẵn trong app; dự phòng Atkinson Hyperlegible Next |

### 3.2. Backend — Supabase

| Thành phần | Sử dụng |
|---|---|
| **PostgreSQL** | CSDL chính; **RLS** cho mọi bảng theo `parent_id` |
| **Auth** | Email/mật khẩu; JWT cho RLS; một vai trò duy nhất là phụ huynh |
| **Edge Functions** (Deno, TS) | `breakdown-task`, `generate-story`, `summarize-week`; thư mục `_shared/` gồm `llm.ts`, `icons.ts` (danh sách khoá icon), `rules.ts` (luật kiểm tra tự động), `schemas.ts` |
| **Storage** | Không dùng ở MVP (không lưu ảnh của trẻ) |
| **Studio** | Nhóm xem `ai_feedback`, dữ liệu đánh giá AI |

### 3.3. Tầng AI

| Hạng mục | Lựa chọn |
|---|---|
| LLM | **Gói miễn phí, không cần thẻ:** Groq (chính) + Gemini API Flash/Flash-Lite (so sánh, dự phòng), qua adapter `llm.ts` (cả hai có API tương thích OpenAI hoặc SDK riêng). Chi tiết ở bảng dưới |
| Vị trí gọi | **Chỉ từ Edge Function**; key trong Supabase Secrets |
| Định dạng đầu ra | JSON + Zod; sai schema thử lại 1 lần |
| Ràng buộc icon | Gửi danh sách khoá icon trong prompt; Zod `enum` kiểm tra; khoá lạ thay bằng icon mặc định và gắn cờ |
| Kiểm tra tự động | `rules.ts`: độ dài câu, số bước/trang, từ cấm, từ chẩn đoán, câu mệnh lệnh/đe doạ → `flags` hiện thành checklist khi duyệt |
| Duyệt | Bắt buộc phụ huynh duyệt trước khi trẻ thấy |
| Cache | `weekly_summaries` theo `(child_id, week_start, data_hash)` |
| Giới hạn | `ai_usage`: 20 lượt / tài khoản / ngày |

**Lựa chọn LLM miễn phí** (số liệu từ các trang tổng hợp, tháng 8–11/2026; hạn mức thay đổi thường xuyên, **xem lại trang giới hạn của nhà cung cấp trước khi chốt**):

| Nhà cung cấp | Mô hình gợi ý | Hạn mức miễn phí (tham khảo) | Ưu | Nhược |
|---|---|---|---|---|
| **Groq** (chính) | `llama-3.3-70b-versatile` hoặc mô hình mở lớn khác trong danh sách free | ~30 yêu cầu/phút, ~1.000 yêu cầu/ngày cho 70B (8B: ~14.400/ngày) | Không cần thẻ; rất nhanh; tương thích OpenAI SDK; không dùng dữ liệu để huấn luyện | Chỉ mô hình mở; tiếng Việt kém hơn mô hình thương mại lớn; giới hạn token/phút thấp |
| **Gemini API** (so sánh, dự phòng) | Flash / Flash-Lite | Thay đổi theo tài khoản, đã bị cắt giảm nhiều từ cuối 2025; xem trong AI Studio | Không cần thẻ; tiếng Việt tốt; hỗ trợ JSON có cấu trúc | Hạn mức không ổn định; với gói miễn phí, dữ liệu gửi đi có thể được dùng để cải thiện sản phẩm (đọc lại điều khoản) |
| OpenRouter (`:free`) | Các mô hình gắn `:free` | 20 yêu cầu/phút, 50 yêu cầu/ngày (1.000 nếu từng nạp ≥ 10 USD) | Một API cho nhiều mô hình | 50/ngày quá ít cho đánh giá AI |
| GitHub Models | Mô hình của OpenAI, Meta… | ~50–150 yêu cầu/ngày, giới hạn khoảng 8K token đầu vào | Dùng tài khoản GitHub | Giới hạn token sát với prompt có danh sách icon |

**Cách dùng:**
- `llm.ts` đọc `LLM_PROVIDER` / `LLM_MODEL`; mỗi function có thể cấu hình riêng.
- Tuần 2: chạy bộ 20 việc (`03` §9) trên cả Groq và Gemini, chọn mô hình có điểm cao hơn cho `breakdown-task` và `generate-story`.
- `summarize-week` (chứa ghi chép về trẻ) **ưu tiên Groq**, vì điều khoản không dùng dữ liệu để huấn luyện.
- Gặp lỗi 429 thì `llm.ts` thử nhà cung cấp còn lại một lần trước khi trả `AI_UNAVAILABLE`.
- Hạn mức 20 lượt/tài khoản/ngày của app giữ tổng số lượt gọi trong giới hạn gói miễn phí khi demo.

**Tính năng AI** (chi tiết `03-spec-ai.md`):

| Tính năng | Edge Function | Phụ huynh chờ? | Timeout |
|---|---|---|---|
| Chia nhỏ việc | `breakdown-task` | Có | 15 giây |
| Câu chuyện xã hội + câu hỏi | `generate-story` | Có | 20 giây |
| Tóm tắt tuần | `summarize-week` | Có (lần đầu mỗi tuần) | 20 giây |

### 3.4. Công cụ phát triển & build

| Hạng mục | Công nghệ |
|---|---|
| Quản lý mã nguồn | Git + GitHub (pull request, review chéo) |
| Lint / format | ESLint, Prettier |
| Kiểm thử | jest-expo, React Native Testing Library; SQL test RLS qua Supabase CLI; script đánh giá AI |
| Build | **EAS Build**: `development` (dev client) và `preview` (APK demo) |
| Cập nhật nhanh | **EAS Update** |
| Supabase CLI | Migration, chạy Edge Functions cục bộ, `supabase gen types` |
| Sơ đồ | Mermaid (`mmdc`) cho báo cáo LaTeX |
| Môi trường dev | Arch Linux; máy Android thật; emulator tuỳ chọn (`android-studio` từ AUR) |

---

## 4. Mô hình dữ liệu (tóm tắt)

Chi tiết ở `02-thiet-ke-he-thong.md` mục 4.

| Nhóm | Bảng |
|---|---|
| Người dùng | `profiles` (phụ huynh), `children` (gồm cài đặt giác quan) |
| Lịch trình & việc | `schedules`, `schedule_items`, `tasks`, `task_steps` |
| Câu chuyện | `stories`, `story_pages`, `story_questions`, `story_reminders` |
| Nhật ký | `observations`, `checkins`, `activity_logs`, `story_reads` |
| AI | `weekly_summaries`, `ai_usage`, `ai_feedback` |
| Cục bộ (SQLite) | `cached_content` (nội dung đã duyệt theo bé), `pending_actions` |

---

## 5. Bảo mật & quyền riêng tư

- Mã hoá kết nối TLS; app chỉ chứa `anon key` (được RLS bảo vệ).
- **Ẩn API key khỏi client:** key LLM chỉ nằm trong Supabase Secrets.
- RLS cho mọi bảng: phụ huynh chỉ truy cập dữ liệu có `parent_id = auth.uid()` hoặc thuộc bé của mình.
- **Tối thiểu dữ liệu trẻ em:** không ảnh, không giọng nói, không vị trí, không tên thật. App **không xin** quyền camera, micro, vị trí; chỉ xin quyền thông báo (khi đặt nhắc lần đầu).
- Gửi cho LLM chỉ: biệt danh (hoặc "bé"), tuổi, xưng hô, khả năng đọc, nội dung phụ huynh nhập. Không gửi email, ID tài khoản.
- Màn hình đồng ý khi đăng ký; xoá tài khoản xoá toàn bộ dữ liệu.
- Edge Function xác thực JWT, kiểm tra quyền sở hữu `child_id`, kiểm tra đầu vào bằng Zod, giới hạn tần suất.

---

## 6. Phương án đã cân nhắc

| Phương án | Lý do không chọn |
|---|---|
| Camera nhận diện biểu cảm (MediaPipe / TFLite) | Độ chính xác thấp với trẻ tự kỷ, dữ liệu nhạy cảm, cần native module (xem `00` mục 7.2) |
| Phân loại âm thanh tiếng khóc (YAMNet) | Không phân biệt được nguyên nhân; nghe micro liên tục; giới hạn chạy nền của Android |
| LLM chọn ảnh tự do / sinh ảnh bằng AI | Ảnh không nhất quán giữa các trang, khó kiểm soát; chọn từ bộ icon đóng gói ổn định và dùng được offline |
| Gọi API ARASAAC lúc chạy | Phụ thuộc mạng ở chế độ trẻ; đóng gói sẵn tập icon cần dùng |
| Push server (Expo Push) | Nhắc đọc truyện chỉ cần thông báo cục bộ |
| Firebase | Nhóm đã quen Supabase (Postgres, RLS) từ Newspulse |
| Android native (Kotlin + Compose) | Tốn thời gian hơn cho cùng phạm vi; không dùng chung TypeScript với backend |
| Chạy LLM trên thiết bị | Chất lượng tiếng Việt của mô hình nhỏ chưa đủ; tăng kích thước APK |

---

## 7. Cấu trúc thư mục dự kiến

```
emotion-buddy/
├── app/                        # Expo Router
│   ├── (auth)/                 # đăng nhập, đăng ký, đồng ý
│   ├── (parent)/               # tab: Hôm nay, Thư viện, Nhật ký, Cài đặt
│   │   ├── schedule/[id].tsx
│   │   ├── task/[id].tsx       # tạo / duyệt việc
│   │   ├── story/new.tsx       # tạo truyện
│   │   ├── story/[id].tsx      # duyệt truyện + đặt nhắc
│   │   ├── observation/[id].tsx # ghi nhanh quan sát (modal)
│   │   ├── week.tsx
│   │   └── child/[id].tsx      # hồ sơ bé, cài đặt giác quan
│   └── (child)/                # chế độ trẻ, toàn màn hình
│       ├── index.tsx
│       ├── schedule.tsx
│       ├── task/[id].tsx
│       ├── stories.tsx
│       ├── story/[id].tsx
│       ├── checkin.tsx
│       ├── calm.tsx
│       └── game.tsx
├── components/                 # Bear, IconTile, StepCard, StoryPage, ReviewChecklist, ParentGate, AiLabel…
├── assets/
│   ├── icons/                  # bộ icon + icons.json (khoá, từ khoá tiếng Việt)
│   ├── lottie/
│   └── sounds/
├── lib/
│   ├── supabase.ts
│   ├── repositories/           # child, schedule, task, story, journal, ai
│   ├── offline/                # SQLite, hàng đợi đồng bộ
│   ├── pdf/                    # mẫu HTML xuất PDF
│   └── schemas/                # Zod (dùng chung với Edge Functions)
├── store/                      # Zustand: childMode, sensorySettings
├── constants/                  # design tokens
├── supabase/
│   ├── migrations/             # schema, RLS
│   ├── functions/              # breakdown-task, generate-story, summarize-week, _shared/{llm,icons,rules,schemas}.ts
│   ├── tests/                  # RLS, bộ dữ liệu đánh giá AI
│   └── seed.sql
├── app.json
└── eas.json
```
