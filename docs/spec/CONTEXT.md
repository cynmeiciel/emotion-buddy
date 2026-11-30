# Emotion Buddy — Bối cảnh dự án (đọc trước tiên)

Tài liệu này tóm tắt toàn bộ quá trình thảo luận trước khi chuyển sang project mới, để mọi phiên làm việc sau không phải hỏi lại. Cập nhật: 11/11/2026.

---

## 1. Dự án là gì

- Bài tập lớn môn phát triển ứng dụng di động, nhóm 3 sinh viên, 8 tuần, 3 giai đoạn MVP.
- Yêu cầu đề bài: app mobile **hỗ trợ trẻ tự kỷ**, có tích hợp AI/LLM.
- Nhóm đã làm một dự án trước là **Newspulse** (app đọc báo tích hợp AI, Expo + Supabase). Bộ tài liệu Emotion Buddy **dùng khung xương của Newspulse**: cùng bộ 7 file (00–05 + tech-stack), cùng quy ước mã hoá (US/FR/NFR/UC/T), cùng cách chia giai đoạn GĐ1–GĐ3. Khung chi tiết ở `khung-tai-lieu.md`.
- Môi trường dev của người dùng: **Arch Linux**.

## 2. Hành trình ra quyết định

### 2.1. Ý tưởng gốc (đã bỏ)

Bạn ảo hình gấu tương tác với trẻ và **giám sát** trạng thái để cảnh báo bố mẹ:
- Camera trước nhận diện biểu cảm khi trẻ chơi game.
- Micro phân tích tiếng khóc/la hét để đoán "khủng hoảng hay làm nũng", tự bật nhạc thiền/white noise.
- Báo cáo thời gian thực cho bố mẹ.

### 2.2. Vì sao bỏ

| Thành phần | Lý do |
|---|---|
| Nhận diện biểu cảm | Mô hình thường huấn luyện trên mặt người lớn (FER-2013 ~70%); trẻ tự kỷ biểu cảm không điển hình nên kém chính xác hơn |
| Phân biệt khủng hoảng / làm nũng qua âm thanh | Không có dữ liệu có nhãn; chuyên gia cũng không phân biệt được chỉ qua âm thanh |
| Tự động phản ứng khi phát hiện meltdown | Trẻ đang quá tải giác quan; thêm âm thanh/hình ảnh có thể làm nặng hơn |
| Cảnh báo cho bố mẹ | Báo sai nhiều → bỏ qua; bỏ sót → yên tâm sai |
| Chung | Camera/micro liên tục ghi dữ liệu trẻ em; Android 10+ hạn chế micro chạy nền |

Người dùng yêu cầu: **bỏ hết phần rủi ro/khó, giữ yêu cầu đơn giản, vẫn có AI/LLM liên quan tới tự kỷ.**

### 2.3. Nghiên cứu đối chiếu (đã làm) và kết luận

| Phát hiện | Hệ quả |
|---|---|
| NCAEP 2020 liệt kê 28 EBP, gồm Visual Supports, Task Analysis, Social Narratives, Parent-Implemented Intervention, Technology-Aided Instruction | Chọn tính năng theo các EBP này |
| Lịch trình bằng hình là EBP (Knight 2015), hiệu quả nhất khi kèm gợi ý + khen thưởng | **Lịch trình + chia nhỏ việc là trung tâm**; có tick, gấu khen, mức gợi ý |
| Câu chuyện xã hội: hiệu quả trung bình nhỏ, không đồng đều; tốt hơn khi đọc ngay trước tình huống, một hành vi, có kiểm tra hiểu | Mỗi truyện một hành vi; 2–3 câu hỏi kiểm tra hiểu; nhắc đọc trước tình huống |
| SS-GEN (AAAI 2025): LLM khó tự tuân thủ ràng buộc social story, cần người lọc. AutiHero (2025): phụ huynh tạo/chỉnh/đọc cùng con, tự tin hơn | **Phụ huynh duyệt bắt buộc** |
| Luyện nhận diện cảm xúc: chưa rõ chuyển ra đời sống | Mini-game chỉ là tính năng phụ, không tuyên bố hiệu quả |
| Alexithymia ở ~1/2 người tự kỷ; tự đánh giá của trẻ và đánh giá của phụ huynh không tương quan | Dữ liệu "trẻ tự chọn cảm xúc" không đủ tin cậy cho AI; thêm lựa chọn cảm giác cơ thể; tóm tắt tuần dựa vào **quan sát của phụ huynh** |
| Zones of Regulation: ASAT cho rằng chưa đủ bằng chứng | Dùng màu như hỗ trợ trực quan, không lập luận hiệu quả dựa vào nó |
| Mindfulness: có triển vọng, nghiên cứu yếu; dạng vận động có thể hợp hơn | Góc thư giãn giữ lại, không tuyên bố hiệu quả |
| Việt Nam: thiếu chuyên gia cả số lượng lẫn chất lượng; phụ huynh bận; có lo ngại phụ huynh tự can thiệp không cần chuyên gia | Định vị **công cụ cho phụ huynh, phối hợp với chuyên gia**; có xuất PDF gửi giáo viên |

Danh sách nguồn đầy đủ ở `00-tong-quan.md` mục 3.

## 3. Bản chốt (tóm tắt)

**Một câu:** App giúp phụ huynh chuẩn bị cho trẻ tự kỷ trước hoạt động hằng ngày và tình huống mới, bằng lịch trình bằng hình và câu chuyện xã hội do AI soạn nháp, phụ huynh duyệt; bạn đồng hành là chú gấu.

- **Đối tượng:** trẻ ~4–10 tuổi, hiểu tranh và câu ngắn, dùng cùng phụ huynh.
- **Trung tâm:** lịch trình bằng hình · AI chia nhỏ việc · AI câu chuyện xã hội.
- **Phụ:** nhật ký quan sát + AI tóm tắt tuần · trẻ check-in cảm xúc/cảm giác · góc thư giãn · mini-game (cắt đầu tiên) · xuất PDF.
- **AI:** 3 Edge Function `breakdown-task`, `generate-story`, `summarize-week`. Nội dung AI luôn là nháp, phụ huynh duyệt; không gửi tên thật; LLM chỉ chọn icon trong danh sách có sẵn.
- **Ngoài phạm vi:** camera, micro, phát hiện meltdown, cảnh báo thời gian thực, chatbot với trẻ, chẩn đoán, ảnh thật của trẻ.
- **Stack:** Expo + React Native + TypeScript, Supabase (Postgres + RLS, Auth, Edge Functions), LLM qua adapter, expo-speech, expo-sqlite, expo-notifications (cục bộ), expo-print. APK qua EAS.
- **Chia việc:** SV1 chế độ trẻ & UI · SV2 phụ huynh, backend, offline, PDF · SV3 AI, prompt, đánh giá, icon, TTS.
- **Lộ trình:** GĐ1 (tuần 1–3) tài khoản, hồ sơ bé, lịch trình, AI chia việc, chế độ trẻ · GĐ2 (4–6) câu chuyện, nhật ký, tóm tắt tuần, offline · GĐ3 (7–8) thư giãn, check-in, mini-game, PDF, kiểm thử, báo cáo.

## 4. Trạng thái bộ tài liệu

| Đợt | File | Trạng thái |
|---|---|---|
| 1 | `00-tong-quan.md` | ✅ v1.1 (khảo sát sơ bộ, D10 LLM) |
| 1 | `01-yeu-cau.md` | ✅ v1.0 (17 US, FR-01→63, NFR-01→18, 17 UC, 6 UC chi tiết) |
| 1 | `tech-stack.md` | ✅ v1.2 (font, biểu đồ, route, LLM miễn phí) |
| 2 | `02-thiet-ke-he-thong.md` | ✅ v1.0 (9 sơ đồ Mermaid đã kiểm tra cú pháp; ERD 17 bảng; RLS; API; offline, nhắc, PDF) |
| 3 | `03-spec-ai.md` | ✅ v1.2 (prompt + Zod cho 3 function, 17 mã cờ `rules.ts`, checklist duyệt, bộ đánh giá; nhãn AI gộp trạng thái kiểm tra) |
| 4 | `04-spec-giao-dien.md` | ✅ v1.1 (13 màn phụ huynh P0–P12 + sheet, 8 màn trẻ C1–C8, wireframe, design tokens, A1–A8, G1–G8; khớp mockup) |
| 5 | `05-ke-hoach-kiem-thu.md` | ✅ v1.1 (phân công, lịch 8 tuần M1–M5, 13 rủi ro, 37 kịch bản T-01→T-37, DoD, kịch bản video) |

## 5. Quyết định chờ nhóm xác nhận

1. Môn học, tên nhóm, thành viên, GVHD (đang để placeholder trong `00`).
2. Bộ icon: ARASAAC hay bộ khác — **kiểm tra giấy phép** (nhóm hiểu là CC BY-NC-SA, chưa xác minh).
3. Khoá thoát chế độ trẻ: giữ 3 giây + phép cộng tổng ≤ 20.
4. Giới hạn: 3 hồ sơ bé / tài khoản; 20 lượt AI / ngày; tóm tắt tuần cần ≥ 3 quan sát.
5. ~~Nhà cung cấp LLM~~ → D10: gói miễn phí Groq (chính) + Gemini Flash (so sánh/dự phòng); chốt mô hình sau đánh giá tuần 2.
6. Có liên hệ được giáo viên giáo dục đặc biệt / phụ huynh để kiểm chứng không.
7. ~~Font và thư viện biểu đồ~~ → đã chốt ở `04`: Lexend, react-native-gifted-charts.

## 6. Việc còn thiếu

- `00` mục 4 đã có khảo sát sơ bộ (đủ theo yêu cầu, không đi sâu giá/tính năng).
- Mockup trên canvas "Emotion Buddy — Mockup GĐ1": https://claude.ai/artifact/9GBNXKYxFi1BqdGFzyKyku
  - GĐ1 (8 màn): C1, C2, C3, Khen, ParentGate, P2, P7, P12.
  - GĐ2 (7 màn): C4, C5 (trang truyện), C5 (câu hỏi), P8, P9, P10, P11.
  - GĐ3 (4 màn): C6 check-in, C7 góc bình tĩnh, C8 trò chơi, sheet xuất PDF.
  - Đã đủ 19 màn theo `04` §2 (trừ P0, P1, P3, P4, P5, P6 — màn phụ huynh dạng danh sách/biểu mẫu chuẩn, chưa vẽ).
  - Đã qua 2 vòng rà visual (11/11/2026); tài liệu `03` v1.2, `04` v1.1, `05` v1.1 đã khớp với mockup (xem §12).

## 7. Quyết định thiết kế chốt trong `02` (11/11/2026)

- Màn hình chế độ trẻ **không gọi mạng**: chỉ đọc SQLite (`cached_content`) + icon đóng gói, ghi log vào `pending_actions`.
- `childMode` lưu bền: đóng/mở lại app vẫn ở chế độ trẻ; không cho đăng xuất khi đang ở chế độ trẻ.
- Tạo/sửa lịch trình, việc, truyện chỉ khi online; offline chỉ ghi quan sát và log → không có xung đột nội dung.
- Edge Function lưu nháp qua RPC `save_task_draft` / `save_story_draft` (1 giao dịch); hạn mức qua `consume_ai_quota` / `refund_ai_quota` (hoàn lượt khi AI lỗi).
- Tóm tắt tuần cache theo `data_hash`; cùng dữ liệu thì không tính lượt.
- Nhắc đọc truyện chỉ đặt trên máy đã tạo nhắc (`device_id`).
- Trigger: tối đa 3 bé; duyệt việc cần ≥ 2 bước, truyện ≥ 3 trang.
- Mã lỗi: `INVALID_INPUT`, `UNAUTHORIZED`, `NOT_OWNER`, `NOT_ENOUGH_DATA`, `RATE_LIMIT`, `AI_UNAVAILABLE`.

## 8. Quyết định chốt trong `03` (11/11/2026)

- Cờ `warn` không chặn duyệt nhưng phụ huynh phải sửa hoặc bấm "Đã xem, giữ nguyên"; truyện phải lướt hết trang ở chế độ xem trước mới duyệt được.
- Một số cờ khiến server tự tạo lại 1 lần (không tính thêm lượt), giữ bản ít cờ hơn.
- Truyện: LLM gắn nhãn loại câu (descriptive/perspective/affirmative/directive) để kiểm tra tỉ lệ mô tả ≥ 2 × chỉ dẫn; nhãn không lưu DB.
- Độ dài câu: 4–5 tuổi ≤ 8 từ, 6–10 tuổi ≤ 12 từ; bước luôn ≤ 8 từ.
- Tóm tắt tuần: mỗi quy luật dẫn ≥ 2 mã quan sát; check-in chỉ gửi số đếm; không gửi biệt danh/tuổi; `payload` có thêm `patterns` (đã cập nhật `02`).
- LLM được phép từ chối yêu cầu không phù hợp (`refuse`) → `INVALID_INPUT`, hoàn lượt.
- temperature: 0.2 / 0.5 / 0.2; max_tokens: 500 / 1.200 / 600.

## 9. Quyết định chốt trong `04` (11/11/2026)

- Font **Lexend** (có tiếng Việt, OFL); dự phòng Atkinson Hyperlegible Next (cần thử dấu tiếng Việt).
- Biểu đồ **react-native-gifted-charts** (đã cập nhật `tech-stack.md` v1.1).
- Bảng màu nền ấm `#F7F5F0`, màu chính `#2F6B62`; mọi cặp chữ/nền đã tính tương phản ≥ 4.5:1.
- Chế độ trẻ: khung 3 vùng cố định (Về + khoá trên; loa + Xong/Tiếp dưới); không vuốt chuyển trang; không đồng hồ, điểm, âm báo sai.
- Mặc định giác quan: âm thanh `low` (30%), chuyển động `reduced` (chỉ fade ≤ 200 ms).
- `font_scale` 1/2/3 = ×1.0/1.15/1.3 cho chữ chế độ trẻ.
- Nút Duyệt truyện chỉ bật khi đã xem hết trang ở tab "Xem như bé" và xử lý hết cờ `warn`.
- Chế độ tối ngoài phạm vi MVP. Mockup: 19 màn trên canvas (§6); danh sách ở `04` §2.

## 10. Quyết định chốt trong `05` (11/11/2026)

- Thứ tự cắt giảm: mini-game → check-in → xuất PDF → góc bình tĩnh → AI tóm tắt tuần (giữ biểu đồ). Không cắt: lịch trình, AI chia việc, AI câu chuyện, màn duyệt, chế độ trẻ offline.
- Tuần 1 bắt buộc: kiểm tra giấy phép icon, thử Lottie + TTS `vi-VN` trên máy thật, SQL test RLS, khảo sát sản phẩm.
- Kiểm tra quyền APK (T-27): không có CAMERA / RECORD_AUDIO / LOCATION; chặn quyền thừa bằng `android.blockedPermissions` trong `app.json`.
- Kiểm chứng người dùng chỉ ghi nhận xét của người lớn; không thu dữ liệu của trẻ.

## 11. Trạng thái và việc tiếp theo

Bộ tài liệu 00–05 + tech-stack đã đủ v1.0. Việc tiếp theo có thể làm:
1. Nhóm xác nhận các mục ở §5 (đặc biệt: thông tin nhóm, giấy phép icon, nhà cung cấp LLM).
2. ~~Góp ý mockup~~ (đã rà 2 vòng, xem §12); vẽ thêm P0, P1, P3–P6 nếu cần cho báo cáo.
3. Tạo tài khoản Groq + Gemini AI Studio, lưu key vào Supabase Secrets.
4. Bắt đầu tuần 1 theo `05` §2.3 (repo, schema + RLS, icon).

## 12. Quyết định visual chốt sau rà mockup (11/11/2026)

- **Trạng thái chọn** (cả hai nhánh): nền `primarySoft` + viền 2 dp `primary` + chữ `ink`; chọn nhiều thêm ✓. Màu `primary` đặc chỉ cho nút hành động chính → mỗi màn một điểm nhấn.
- **Khung chế độ trẻ:** vùng dưới luôn có nút chính; chưa dùng được thì mờ, không ẩn (C5 câu hỏi, C8). C1 là ngoại lệ: không nút Về/vùng dưới, loa nằm trong bong bóng lời chào; 4 ô ngang hàng.
- **Màn duyệt (P7/P9):** gộp nhãn AI và kết quả kiểm tra tự động thành một nhãn "AI soạn · {trạng thái}" (`03` §2); câu hỏi tự kiểm là chữ thường, không hộp màu; Duyệt chưa bật thì mờ + khoá + dòng lý do.
- **Phụ huynh:** tránh thẻ lồng thẻ (P11 dải số liệu, P12 nhóm phân cách bằng đường kẻ); vùng chạm ≥ 48 dp; chữ nhỏ nhất 13 / 18.
- **Token chữ:** `h1` 20 / 28; `label` 13 / 18; thêm `childButton` 22 / 28.
- **C8:** khuôn mặt nét `primary` trên nền trung tính — không tô màu cảm xúc để khỏi lộ đáp án.
