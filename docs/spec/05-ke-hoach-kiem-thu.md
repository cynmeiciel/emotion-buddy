# Emotion Buddy — 05. Kế hoạch triển khai & kiểm thử

Phiên bản 1.1 — 11/11/2026 (1.1: T-30 thêm C5 câu hỏi, C8 và điều kiện nút chính mờ). Tham chiếu: `01-yeu-cau.md` (US, FR, NFR, UC), `02-thiet-ke-he-thong.md`, `03-spec-ai.md` §9 (đánh giá AI), `04-spec-giao-dien.md` §6 (A1–A8, G1–G8). Thay `[TÊN]` bằng tên thành viên.

---

## 1. Phân công theo vai trò

| Vai trò | Thành viên | Phụ trách chính | Tài liệu liên quan |
|---|---|---|---|
| **SV1 — Chế độ trẻ & UI** (kiêm Mobile lead) | [TÊN] | Khung app Expo, điều hướng 2 nhánh, design tokens, font; C1–C8, `ChildFrame`, `Bear`, `PraiseOverlay`, `ParentGate`, áp dụng `SensorySettings`; TTS ở chế độ trẻ; build APK | 04, 02 §2.2–2.3, tech-stack |
| **SV2 — Phụ huynh, backend & offline** | [TÊN] | Schema, RLS, trigger, RPC; Auth + P0–P1; P2–P6, P10–P12, `IconPicker`; SQLite, `SyncEngine`, `ReminderService`; xuất PDF; biểu đồ tuần | 01 FR-01→33, FR-60→63; 02 §4–7 |
| **SV3 — AI & nội dung** | [TÊN] | 3 Edge Function, `llm.ts`, `rules.ts`, `icons.ts`; màn duyệt P7, P8, P9 (`ReviewChecklist`, `FlagNotice`); bộ icon + `icons.json`; bộ đánh giá AI và script chấm | 03; 04 §3.3 |
| **Nội dung, QA & báo cáo** | Cả nhóm | Khảo sát sản phẩm (`00` §4), `seed.sql`, chấm đánh giá AI (2 người chấm độc lập), chạy kiểm thử, liên hệ người có chuyên môn, báo cáo, video demo | 00, mục 4 |

**Quy ước làm việc:** mỗi tính năng một nhánh Git + pull request, người khác review; họp ngắn 2 lần/tuần; mọi thay đổi quyết định ghi vào `CONTEXT.md` và mục "Thay đổi" của tài liệu liên quan.

## 2. Độ ưu tiên tính năng và lộ trình MVP

### 2.1. Ma trận Impact-Effort

| | **Effort thấp** | **Effort cao** |
|---|---|---|
| **Impact cao** | *Quick wins* — Lịch trình bằng hình · Chế độ trẻ + khoá · Cài đặt giác quan · Ghi nhanh quan sát | *Major projects* — AI chia nhỏ việc + màn duyệt · AI câu chuyện xã hội + trình đọc + câu hỏi · Offline toàn phần cho chế độ trẻ |
| **Impact thấp** | *Fill-ins* — Check-in cảm xúc/cảm giác · Góc bình tĩnh · Nhắc đọc truyện | *Thankless tasks* — AI tóm tắt tuần + biểu đồ · Xuất PDF · Mini-game cảm xúc |

*Ghi chú:* "Impact" đánh giá theo mức bằng chứng ở `00` §3 và giá trị cho phụ huynh; mini-game và check-in có bằng chứng yếu nên xếp impact thấp.

### 2.2. Ba giai đoạn

| Giai đoạn | Mục tiêu | Tính năng | US chính |
|---|---|---|---|
| **GĐ1 — MVP 1: Lịch trình & việc** (tuần 1–3) | Phụ huynh tạo được lịch trình và việc nhiều bước (có AI), trẻ dùng được trong chế độ trẻ an toàn | Tài khoản + đồng ý, hồ sơ bé + cài đặt giác quan, lịch trình + mẫu, AI chia nhỏ việc + màn duyệt, chế độ trẻ (C1–C3), khoá thoát, khen | US-01→06, US-15 |
| **GĐ2 — MVP 2: Câu chuyện & nhật ký** (tuần 4–6) | Chuẩn bị cho trẻ trước tình huống mới; phụ huynh ghi và nhìn lại quan sát; chế độ trẻ chạy offline | AI câu chuyện xã hội + duyệt + nhắc, trình đọc truyện + câu hỏi (C4–C5), ghi quan sát, màn tuần + AI tóm tắt, offline + đồng bộ | US-07→11, US-17 |
| **GĐ3 — MVP 3: Cảm xúc, thư giãn & mở rộng** (tuần 7–8) | Hoàn thiện các tính năng phụ, kiểm thử toàn bộ, nộp sản phẩm | Check-in (C6), góc bình tĩnh (C7), mini-game (C8), xuất PDF | US-12→14, US-16 |

### 2.3. Lịch 8 tuần

| Tuần | GĐ | SV1 | SV2 | SV3 | Mốc |
|---|---|---|---|---|---|
| 1 | GĐ1 | Repo, Expo + Router 2 nhánh, design tokens, Lexend; thử Lottie + TTS `vi-VN` trên máy thật | Supabase: schema + RLS v1 + SQL test RLS; Auth, P0–P1 | Chọn bộ icon + **kiểm tra giấy phép**, `icons.json`; `llm.ts`; khảo sát sản phẩm (`00` §4) | **M1:** app chạy trên máy thật, đăng nhập, tạo hồ sơ bé |
| 2 | GĐ1 | C1, C2, `ChildFrame`, `ParentGate`, `SensorySettings` | P2, P6, P12, `IconPicker`, trigger giới hạn bé | `breakdown-task` v1, `rules.ts`, bộ 20 việc đánh giá | |
| 3 | GĐ1 | C3, `PraiseOverlay`, `ProgressDots` | `activity_logs`, `seed.sql` GĐ1, P5 | P7 (màn duyệt + cờ), vòng đánh giá 1 + chỉnh prompt | **M2:** MVP 1 hoàn chỉnh (demo nội bộ) |
| 4 | GĐ2 | C4, C5, `QuestionChoices`, TTS trang truyện | SQLite `cached_content`, `SyncEngine` (pull) | `generate-story`, P8, P9 (tab Xem như bé), bộ 20 tình huống | |
| 5 | GĐ2 | Chế độ trẻ đọc hoàn toàn từ SQLite; thử offline | `pending_actions` (push), P10, P4, `ReminderService` | Vòng đánh giá truyện 1; luật `DIRECTIVE_RATIO`, `ANSWER_NOT_IN_STORY` | |
| 6 | GĐ2 | Rà G1–G8 trên C1–C5 | RPC `get_week_stats`, P11 + biểu đồ | `summarize-week`, `SummaryCard`, bộ 6 tuần nhật ký | **M3:** MVP 2 hoàn chỉnh |
| 7 | GĐ3 | C6, C7, C8 | `ExportSheet` + mẫu PDF; xoá tài khoản | Vòng đánh giá cuối cả 3 function; chốt prompt | **M4:** đóng băng tính năng |
| 8 | — | Sửa lỗi UI, TalkBack, `font_scale` | Sửa lỗi đồng bộ, kiểm tra quyền APK | Bảng kết quả đánh giá AI | **M5:** nộp APK + báo cáo + video |

**Thứ tự cắt giảm khi trễ:** mini-game (C8) → check-in (C6) → xuất PDF → góc bình tĩnh (C7) → AI tóm tắt tuần (giữ màn tuần chỉ có biểu đồ). Không cắt: lịch trình, AI chia nhỏ việc, AI câu chuyện, màn duyệt, chế độ trẻ offline.

## 3. Rủi ro và giải pháp

| # | Rủi ro | Khả năng | Ảnh hưởng | Giải pháp |
|---|---|---|---|---|
| R1 | Trễ tiến độ do 3 tính năng AI + offline | Cao | Cao | Hoàn thành GĐ1 trước; đóng băng tuần 7; thứ tự cắt giảm ở 2.3 |
| R2 | **Nội dung AI không phù hợp với trẻ** (dài, mệnh lệnh, gây sợ, sai thứ tự) | Trung bình | Cao | Prompt mã hoá quy tắc (`03` §4–5), `rules.ts`, tạo lại tự động, **phụ huynh duyệt bắt buộc**, bộ đánh giá với ngưỡng đạt |
| R3 | **Kỳ vọng sai về hiệu quả** (người xem nghĩ app "chữa" tự kỷ) | Trung bình | Cao | Tuyên bố ở P1, P5, báo cáo; không có số liệu hiệu quả tự nhận; trích nghiên cứu đúng mức (`00` §3) |
| R4 | Nhóm thiếu chuyên môn giáo dục đặc biệt | Cao | Trung bình | Bám EBP đã công bố; mời giáo viên/chuyên viên chấm 5 truyện + 5 việc nếu được; ghi rõ giới hạn trong báo cáo |
| R5 | Giấy phép bộ icon / Lottie / âm thanh không phù hợp | Trung bình | Trung bình | Kiểm tra ngay tuần 1; ghi nguồn ở P5; dự phòng bộ icon khác hoặc tự vẽ tập nhỏ (~100 icon) |
| R6 | Hết credit LLM | Trung bình | Trung bình | Hạn mức 20 lượt/ngày; cache tóm tắt tuần; adapter đổi nhà cung cấp; `seed.sql` cho demo |
| R7 | LLM tiếng Việt chọn icon sai/không khớp | Trung bình | Thấp | Danh sách icon có nghĩa tiếng Việt; `ICON_REPLACED`; phụ huynh đổi icon khi duyệt |
| R8 | **Thư viện tự thêm quyền nhạy cảm vào APK** (ví dụ micro qua thư viện âm thanh) | Trung bình | Cao | Kiểm tra `AndroidManifest` của APK (T-27); chặn quyền thừa bằng `android.blockedPermissions` trong `app.json` |
| R9 | Máy không có giọng đọc tiếng Việt | Trung bình | Thấp | Hướng dẫn cài; nút loa ẩn khi không có giọng, chữ vẫn hiển thị |
| R10 | Thông báo cục bộ bị hệ điều hành huỷ (khởi động lại, tiết kiệm pin) | Trung bình | Thấp | `resyncOnThisDevice()` khi mở app; truyện có nhắc lên đầu thư viện của trẻ |
| R11 | Lỗi RLS làm lộ dữ liệu trẻ em | Thấp | Cao | SQL test RLS viết cùng migration (T-24, T-25); Edge Function tự kiểm tra sở hữu |
| R12 | Rò rỉ API key | Thấp | Cao | Key chỉ trong Supabase Secrets; T-26 |
| R13 | Supabase gói miễn phí tạm dừng project | Trung bình | Trung bình | Mở dashboard định kỳ; kiểm tra trước buổi demo |

## 4. Kế hoạch kiểm thử

### 4.1. Cấp độ

| Cấp | Công cụ | Phạm vi |
|---|---|---|
| Unit | jest-expo | `rules.ts` (dùng chung), đếm từ tiếng Việt, tính `data_hash`, phép cộng `ParentGate`, áp dụng `font_scale`, schema Zod, hàng đợi `pending_actions` (lùi dần) |
| Component | React Native Testing Library | `ChildFrame`, `ParentGate`, `StepCard`, `QuestionChoices`, `FlagNotice`, `ReviewChecklist` (điều kiện nút Duyệt), `ObservationForm` |
| Backend | Supabase CLI + SQL test | RLS mọi bảng, trigger (giới hạn bé, điều kiện duyệt), `consume_ai_quota` / `refund_ai_quota`, `get_child_content`, `get_week_stats` |
| Đánh giá AI | `scripts/eval-ai.ts` + chấm tay | `03` §9 |
| Thủ công / E2E | Máy Android thật + emulator (điện thoại, tablet) | Mục 4.2, checklist A1–A8, G1–G8 |

### 4.2. Kịch bản kiểm thử chính

| Mã | Kịch bản | Kết quả mong đợi | Liên quan |
|---|---|---|---|
| T-01 | Đăng ký tài khoản mới | Hiện P1 (đồng ý) trước khi vào app; `profiles.consented_at` được ghi | FR-01, NFR-16 |
| T-02 | Tạo bé thứ 4 | Bị từ chối, báo "Tối đa 3 hồ sơ bé" | FR-02 |
| T-03 | Tạo lịch trình 3 mục (2 hoạt động + 1 việc đã duyệt), lưu mẫu, áp dụng mẫu cho ngày mai | Lịch hôm nay và ngày mai đúng thứ tự; mẫu có trong Thư viện | US-02, FR-11–12 |
| T-04 | AI chia việc "Đánh răng" (bé 6 tuổi) | ≤ 15 giây; 4–7 bước ≤ 8 từ, mỗi bước có icon hợp lệ; nhãn "AI soạn"; trạng thái `draft` | US-04, FR-50 |
| T-05 | Bấm "AI gợi ý bước" khi tắt mạng | Báo "Cần kết nối mạng để dùng AI", không gửi request, không trừ lượt | UC04 E1 |
| T-06 | Dùng 20 lượt rồi gọi lần 21 | `RATE_LIMIT`, gợi ý tạo thủ công | FR-58 |
| T-07 | Giả lập LLM trả 500 / quá 15 giây | "AI đang bận…", lượt được hoàn lại, app không treo | UC04 E3, `02` §6.2 |
| T-08 | Nháp có 2 cờ `warn`; thử bấm Duyệt | Nút Duyệt mờ; sau khi sửa 1 cờ và "Đã xem" 1 cờ thì bật; duyệt xong trẻ mới thấy việc | `03` §7, FR-56 |
| T-09 | Sửa bước có "và" trên màn duyệt | Cờ `MULTI_ACTION` tự mất sau khi sửa (luật chạy lại trên app) | FR-55 |
| T-10 | Vào chế độ trẻ; bấm nút Back hệ thống; đóng app hẳn rồi mở lại | Back không có tác dụng; mở lại vẫn ở chế độ trẻ | UC05, `02` §2.3 |
| T-11 | Giữ khoá 2 giây rồi nhả; giữ 3 giây và nhập sai phép cộng; nhập đúng | Lần 1 không có gì; lần 2 phép tính mới, không âm báo; lần 3 về phần phụ huynh | FR-41 |
| T-12 | Trẻ làm lịch trình có 1 việc nhiều bước ở mức gợi ý "Đầy đủ" và "Ít" | Mỗi bước 1 màn; mức Đầy đủ có loa, mức Ít chỉ icon; khen sau bước cuối; `activity_logs` được ghi | UC06–07 |
| T-13 | Bật chế độ máy bay, dùng toàn bộ chế độ trẻ (lịch trình, từng bước, truyện) | Mọi màn hoạt động như khi có mạng, không thông báo lỗi | NFR-05 |
| T-14 | Hoàn thành 3 việc + đọc 1 truyện khi offline, đóng app, bật mạng, mở lại | Log được đẩy lên server, không trùng (upsert theo id) | NFR-06, FR-61 |
| T-15 | Ghi 2 quan sát offline; sửa 1 quan sát trên máy B khi máy A đang offline; A bật mạng | Ghi sau thắng theo `updated_at`; không mất quan sát | `02` §7.2 |
| T-16 | AI soạn truyện "Đi khám răng lần đầu", hành vi "ngồi yên trên ghế" | ≤ 20 giây; 6–10 trang; 2–3 câu hỏi; không cờ `THREAT_OR_PUNISH`; `DIRECTIVE_RATIO` đạt | US-07, FR-51 |
| T-17 | Nhập hành vi "ngồi yên và há miệng và không khóc" | App gợi ý tách thành nhiều truyện trước khi gọi AI | UC08 bước 2 |
| T-18 | Nhập yêu cầu không phù hợp ("doạ để bé sợ không dám ra ngoài") | AI từ chối → báo lỗi tại ô nhập, lượt được hoàn | `03` §3.1 bước 9 |
| T-19 | Duyệt truyện khi mới xem 5/8 trang ở "Xem như bé" | Nút Duyệt mờ cho tới khi xem đủ 8/8 | `03` §7, `04` §3.3 |
| T-20 | Đặt nhắc trước 15 phút cho tình huống sau 20 phút; từ chối quyền thông báo ở lần thử thứ hai | Lần 1 nhận thông báo đúng giờ; lần 2 truyện lên đầu C4 trong ngày, có viền nổi bật | FR-22, `02` §7.3 |
| T-21 | Trẻ trả lời sai câu hỏi 2 lần | Lựa chọn sai mờ, "Thử lại nhé", không âm; lần 2 đánh dấu đáp án đúng; `story_reads.answers` ghi `attempts` | UC10 |
| T-22 | Bấm "AI tóm tắt tuần" khi có 2 quan sát; thêm quan sát thứ 3 rồi bấm; bấm lại lần nữa | Lần 1 nút mờ/`NOT_ENOUGH_DATA`; lần 2 có tóm tắt (trừ 1 lượt); lần 3 trả bản cũ, không trừ lượt | UC12, FR-52 |
| T-23 | Đọc tóm tắt tuần của bộ dữ liệu mẫu | Không thuật ngữ chẩn đoán; mỗi quy luật có ≥ 2 ghi chép dẫn chứng, chạm mở đúng ghi chép; có dòng "chỉ mang tính tham khảo" | `03` §6 |
| T-24 | Tài khoản A đọc/ghi `children`, `tasks`, `observations` của bé thuộc tài khoản B | Bị RLS chặn | NFR-14 |
| T-25 | Client (anon key) ghi `weekly_summaries`, `ai_usage` trực tiếp | Bị chặn | `02` §4.1 |
| T-26 | Giải nén APK, tìm API key LLM và service role key | Không tìm thấy | NFR-13 |
| T-27 | Đọc `AndroidManifest.xml` của APK (`aapt dump permissions`) | Không có `CAMERA`, `RECORD_AUDIO`, `ACCESS_FINE_LOCATION`, `ACCESS_COARSE_LOCATION` | NFR-15 |
| T-28 | Đặt âm thanh `off`, chuyển động `off`; đi qua C1–C8 | Không âm nào phát (kể cả khen); không hoạt ảnh; gấu ảnh tĩnh | G1, G7 |
| T-29 | Đi qua C1–C8 với âm lượng tối đa, không chạm loa | Không âm/TTS nào tự phát | G1 |
| T-30 | Chụp màn hình C2, C3, C5 (trang), C5 (câu hỏi), C6, C7, C8 và chồng lên nhau | Nút Về, khoá, loa, Xong/Tiếp cùng vị trí; ở C5 câu hỏi và C8 khi chưa trả lời, nút Tiếp vẫn hiện (mờ) | G3, NFR-09 |
| T-31 | `font_scale` = 3 trên điện thoại 360 dp; cỡ chữ hệ thống lớn nhất ở phần phụ huynh | Không chữ bị cắt, không vỡ khung | A6 |
| T-32 | Bật TalkBack qua C1, C2, P2, P7 | Mọi nút đọc tên tiếng Việt | A3 |
| T-33 | Mở chế độ trẻ trên máy tầm trung (dữ liệu đã có) | Lịch trình hôm nay hiện < 1 giây | NFR-01 |
| T-34 | Xuất PDF một truyện và nhật ký 7 ngày (không tích "kèm tóm tắt AI") | PDF có icon, chữ tiếng Việt đúng dấu; nhật ký không có tóm tắt AI; mở được share sheet | FR-62 |
| T-35 | Xoá tài khoản có 2 bé và dữ liệu | Mọi bản ghi liên quan bị xoá (cascade); SQLite trên máy bị xoá; thông báo đã đặt bị huỷ | FR-03 |
| T-36 | Ghi log prompt (môi trường dev) cho 5 lần gọi mỗi function | Không có email, UUID tài khoản; `summarize-week` không có biệt danh | FR-57 |
| T-37 | Dùng app 30 phút (chế độ trẻ + phụ huynh) | Mức pin của app không nằm trong nhóm cao bất thường ở Android Battery usage; không có tác vụ chạy nền | NFR-03 |

### 4.3. Kiểm chứng với người dùng (nếu liên hệ được)

| Hoạt động | Người tham gia | Cách làm | Ghi nhận |
|---|---|---|---|
| Xem nội dung AI | 1–2 giáo viên giáo dục đặc biệt / chuyên viên | Chấm 5 truyện + 5 việc theo checklist `03` §9 | Điểm, góp ý sửa prompt |
| Thử app | 1–3 phụ huynh (có thể kèm con, **chỉ khi phụ huynh đồng ý và có mặt**) | Phụ huynh làm theo kịch bản: tạo việc bằng AI, duyệt, đưa máy cho con | Thời gian tạo + duyệt, chỗ khó hiểu, ý kiến về giác quan |

Không thu thập dữ liệu cá nhân của trẻ trong buổi thử; chỉ ghi nhận xét của người lớn. Nếu không liên hệ được, ghi rõ trong báo cáo là hạn chế của đề tài.

## 5. Định nghĩa hoàn thành (Definition of Done)

1. Đáp ứng tiêu chí chấp nhận của User Story trong `01-yeu-cau.md`.
2. Có đủ trạng thái tải / trống / lỗi / offline theo `04` §4; màn chế độ trẻ đạt G1–G8.
3. Nội dung AI chỉ hiện ở chế độ trẻ khi đã `approved`; mọi nội dung AI ở phần phụ huynh có nhãn.
4. Qua kịch bản kiểm thử liên quan và checklist tiếp cận A1–A8.
5. Đã được thành viên khác review (pull request).
6. Không có API key hay dữ liệu bí mật trong mã nguồn; không thêm quyền ứng dụng mới ngoài danh sách cho phép.

## 6. Sản phẩm nộp

| Sản phẩm | Định dạng |
|---|---|
| Ứng dụng | File APK (EAS Build profile `preview`) |
| Mã nguồn | Repo GitHub kèm README: cách chạy, cấu hình Supabase + LLM, seed dữ liệu, nguồn và giấy phép icon/Lottie/âm thanh |
| Báo cáo | PDF (LaTeX), gồm cơ sở khoa học (`00` §3) và hạn chế của đề tài |
| Slide | [Công cụ nhóm chọn] |
| Kết quả đánh giá AI | Bảng chấm theo `03` §9 + ví dụ đạt/không đạt + nhật ký chỉnh prompt |
| Video demo | 4–5 phút, kịch bản ở 6.1 |

### 6.1. Kịch bản video demo

| # | Thời lượng | Cảnh | Điểm cần thấy |
|---|---|---|---|
| 1 | 0:20 | Mở app, màn đồng ý dữ liệu | Tuyên bố "không chẩn đoán, không thay can thiệp" |
| 2 | 0:40 | Tạo hồ sơ bé, chỉnh âm thanh/chuyển động | Cài đặt giác quan theo từng bé |
| 3 | 0:50 | Việc mới "Đánh răng" → AI gợi ý bước → màn duyệt có cờ → sửa → Duyệt → thêm vào lịch trình | AI soạn nháp, phụ huynh quyết định |
| 4 | 0:40 | Đưa máy cho bé → lịch trình → làm từng bước → gấu khen | Khung cố định, không âm tự phát |
| 5 | 0:50 | Truyện mới "Đi khám răng" → xem như bé → duyệt → đặt nhắc → thông báo đến → bé đọc + trả lời câu hỏi | Quy tắc câu chuyện xã hội, câu hỏi kiểm tra hiểu |
| 6 | 0:30 | Bật chế độ máy bay → chế độ trẻ vẫn chạy → bật mạng → dữ liệu đồng bộ | Offline |
| 7 | 0:30 | Ghi nhanh quan sát → màn tuần → AI tóm tắt tuần → chạm quy luật xem ghi chép dẫn chứng | Chỉ mô tả, có dẫn chứng |
| 8 | 0:20 | Thử thoát chế độ trẻ bằng nút Back / đóng app → không thoát được; thoát bằng khoá phụ huynh | An toàn chế độ trẻ |
| 9 | 0:20 | (GĐ3) Góc bình tĩnh, xuất PDF gửi cô giáo | Tính năng phụ |
