# Emotion Buddy — 01. Đặc tả yêu cầu (SRS)

Phiên bản 1.0 — 10/11/2026. Tham chiếu: `00-tong-quan.md`.

**Giai đoạn:** **GĐ1** = Lịch trình & việc (MVP 1, tuần 1–3) · **GĐ2** = Câu chuyện & nhật ký (MVP 2, tuần 4–6) · **GĐ3** = Cảm xúc, thư giãn & mở rộng (MVP 3, tuần 7–8). Lộ trình ở `05-ke-hoach-kiem-thu.md` mục 2.

---

## 1. Tác nhân

| Mã | Tác nhân | Loại | Mô tả |
|---|---|---|---|
| A1 | Phụ huynh (Parent) | Primary | Có tài khoản. Tạo hồ sơ bé; tạo, sửa, duyệt lịch trình, việc, truyện; ghi nhật ký; xem tóm tắt; cài đặt; xuất PDF; bật/thoát chế độ trẻ |
| A2 | Trẻ (Child) | Primary | Không có tài khoản riêng; dùng app trong **chế độ trẻ** trên máy của phụ huynh. Xem lịch trình, làm từng bước, nghe truyện, check-in, thư giãn, chơi mini-game |
| A3 | Dịch vụ AI (LLM) | Secondary | Soạn nháp các bước, câu chuyện, tóm tắt tuần; chỉ được gọi từ Edge Function |
| A4 | Người hỗ trợ chuyên môn (giáo viên, chuyên viên) | Secondary, ngoài hệ thống | Nhận file PDF do phụ huynh xuất; không đăng nhập app |

*Lưu ý: trẻ chỉ thấy nội dung đã được phụ huynh duyệt.*

---

## 2. User Story

| Mã | Tác nhân | User story | Tiêu chí chấp nhận | GĐ |
|---|---|---|---|---|
| US-01 | A1 | Là phụ huynh, tôi muốn tạo tài khoản và hồ sơ cho con | • Đăng ký/đăng nhập email + mật khẩu<br>• Tạo tối đa 3 hồ sơ bé: biệt danh (bắt buộc, ≤ 20 ký tự), năm sinh, cách xưng hô trong truyện ("con", "bé", "mình", "em"), khả năng đọc (chỉ nghe / đọc được chữ)<br>• Màn hình nhắc: "Không cần dùng tên thật của bé" | GĐ1 |
| US-02 | A1 | Là phụ huynh, tôi muốn sắp lịch trình trong ngày của con bằng hình | • Thêm hoạt động từ thư viện icon (tìm theo từ khoá tiếng Việt) hoặc từ việc đã tạo<br>• Mỗi hoạt động: icon, nhãn ≤ 4 từ, giờ (không bắt buộc)<br>• Kéo thả đổi thứ tự; lưu thành mẫu ("Buổi sáng ngày đi học") để dùng lại<br>• Một lịch trình có 2–12 hoạt động | GĐ1 |
| US-03 | A2 | Là trẻ, tôi muốn biết việc tiếp theo là gì | • Màn hình chỉ nổi bật **việc hiện tại**, thấy nhỏ việc tiếp theo<br>• Chạm "Xong" thì việc chuyển sang đã hoàn thành, gấu khen (hoạt ảnh ≤ 2 giây, âm thanh theo cài đặt)<br>• Hoàn thành cả lịch trình: màn hình khen, không có điểm số hay xếp hạng | GĐ1 |
| US-04 | A1 | Là phụ huynh, tôi muốn AI giúp chia một việc thành các bước nhỏ | • Nhập tên việc (≤ 60 ký tự) và ghi chú tuỳ chọn ("bé chưa tự vặn được vòi")<br>• Trong ≤ 15 giây nhận 4–7 bước, mỗi bước một câu ≤ 8 từ và một icon<br>• Sửa câu, đổi icon, thêm/xoá/đổi thứ tự bước; "Tạo lại"<br>• Có nhãn "AI soạn"; chỉ khi bấm "Duyệt" thì trẻ mới thấy<br>• Có thể tự tạo bước thủ công, không cần AI | GĐ1 |
| US-05 | A2 | Là trẻ, tôi muốn làm một việc theo từng bước | • Mỗi màn hình một bước; thanh tiến độ dạng chấm<br>• Hiển thị theo mức gợi ý phụ huynh chọn (đầy đủ / vừa / ít)<br>• Mức đầy đủ: bước được đọc to bằng TTS khi trẻ chạm loa (không tự đọc nếu tắt âm thanh)<br>• Chạm "Xong" sang bước tiếp; bước cuối thì gấu khen | GĐ1 |
| US-06 | A1 | Là phụ huynh, tôi muốn đưa máy cho con mà con không vào nhầm phần của tôi | • Nút "Đưa máy cho bé" chọn hồ sơ bé và vào chế độ trẻ<br>• Thoát: giữ nút góc trên 3 giây, sau đó giải phép cộng hai số có tổng ≤ 20<br>• Trong chế độ trẻ không có: cài đặt, xoá, tạo nội dung, AI | GĐ1 |
| US-07 | A1 | Là phụ huynh, tôi muốn AI soạn câu chuyện xã hội cho một tình huống sắp tới | • Nhập tình huống (≤ 100 ký tự), hành vi mong muốn (≤ 100 ký tự), nơi diễn ra (tuỳ chọn)<br>• Trong ≤ 20 giây nhận: tiêu đề, 6–10 trang (mỗi trang 1–2 câu + 1 icon), 2–3 câu hỏi kiểm tra hiểu (mỗi câu 2–3 lựa chọn bằng icon)<br>• Truyện chỉ nhắm **một** hành vi; nếu nhập nhiều hành vi thì app gợi ý tách | GĐ2 |
| US-08 | A1 | Là phụ huynh, tôi muốn kiểm tra, sửa và lên lịch đọc truyện | • Xem trước như trẻ thấy; sửa câu, icon, câu hỏi; xoá/thêm trang<br>• Checklist duyệt hiện cạnh truyện (mục 3.6, FR-55)<br>• "Duyệt" thì truyện vào thư viện của bé<br>• Đặt nhắc: ngày giờ của tình huống và thời gian nhắc trước (15/30/60 phút); thông báo cục bộ "Đến giờ đọc truyện *[tiêu đề]* với bé" | GĐ2 |
| US-09 | A2 | Là trẻ, tôi muốn nghe câu chuyện và trả lời câu hỏi | • Lật trang bằng nút lớn (không vuốt nhạy)<br>• Chạm loa để nghe trang (TTS tiếng Việt)<br>• Cuối truyện: câu hỏi chọn icon; chọn sai thì gợi ý nhẹ ("Thử lại nhé"), không âm báo lỗi<br>• Lưu lượt đọc và kết quả trả lời vào nhật ký | GĐ2 |
| US-10 | A1 | Là phụ huynh, tôi muốn ghi lại những gì quan sát được ở con | • Ghi nhanh ≤ 30 giây: thời điểm (mặc định bây giờ), nơi (chọn nhanh: nhà / trường / ngoài đường / khác), chuyện gì xảy ra, trước đó là gì, đã làm gì sau đó, mức độ (nhẹ / vừa / mạnh)<br>• Chỉ "chuyện gì xảy ra" là bắt buộc<br>• Ghi được khi offline | GĐ2 |
| US-11 | A1 | Là phụ huynh, tôi muốn xem tóm tắt tuần để nhận ra quy luật | • Màn hình tuần: biểu đồ số quan sát theo ngày và theo khung giờ; số lịch trình/việc/truyện đã hoàn thành<br>• Nút "AI tóm tắt tuần" (cần ≥ 3 quan sát trong tuần): đoạn mô tả ≤ 120 từ + 1–2 gợi ý dùng nội dung có sẵn trong app<br>• Tóm tắt không chẩn đoán, không suy đoán nguyên nhân; có nhãn AI và dòng "Chỉ mang tính tham khảo, hãy trao đổi với chuyên viên"<br>• Tóm tắt lưu theo tuần; bấm lại không gọi AI nếu dữ liệu không đổi | GĐ2 |
| US-12 | A2 | Là trẻ, tôi muốn cho bố mẹ biết con đang thấy thế nào | • 4 cảm xúc (vui, buồn, giận, sợ) + 4 cảm giác (ồn quá, mệt, đau, đói) + "không biết"<br>• Mỗi lựa chọn có icon và nhãn; chọn xong gấu phản hồi trung tính ("Cảm ơn con đã cho gấu biết")<br>• Phụ huynh bật/tắt tính năng, chọn các mục hiển thị | GĐ3 |
| US-13 | A2 | Là trẻ, tôi muốn có chỗ để bình tĩnh lại | • Thở theo gấu: gấu phồng/xẹp bụng theo nhịp (mặc định hít 4 giây, thở 4 giây; phụ huynh chỉnh 3–6 giây), không đếm số<br>• Chạm bong bóng: bong bóng trôi chậm, chạm thì vỡ nhẹ<br>• Âm thanh nền chỉ phát khi phụ huynh đã chọn trước và trẻ chạm nút phát | GĐ3 |
| US-14 | A2 | Là trẻ, tôi muốn chơi trò ghép cảm xúc | • Ghép khuôn mặt minh hoạ với tên cảm xúc, 4 cảm xúc cơ bản<br>• Không giới hạn thời gian, không điểm trừ | GĐ3 |
| US-15 | A1 | Là phụ huynh, tôi muốn chỉnh mức kích thích của app cho hợp với con | • Theo từng hồ sơ bé: âm thanh (tắt / nhỏ / vừa), chuyển động (tắt / giảm / bình thường), cỡ chữ (3 mức), giọng đọc nhanh/chậm<br>• Mặc định: âm thanh nhỏ, chuyển động giảm | GĐ1 |
| US-16 | A1 | Là phụ huynh, tôi muốn gửi tài liệu của con cho cô giáo | • Xuất PDF: một lịch trình, một việc, một câu chuyện, hoặc nhật ký trong khoảng ngày<br>• Mở share sheet của Android | GĐ3 |
| US-17 | A1, A2 | Là phụ huynh, tôi muốn con dùng được app khi không có mạng | • Lịch trình, việc, truyện đã duyệt và icon dùng được offline<br>• Tick hoàn thành, lượt đọc, quan sát, check-in ghi offline và đồng bộ khi có mạng<br>• Các nút AI báo "Cần kết nối mạng" khi offline | GĐ2 |

---

## 3. Yêu cầu chức năng

### 3.1. Tài khoản & hồ sơ bé

| Mã | Yêu cầu | US | GĐ |
|---|---|---|---|
| FR-01 | Đăng ký, đăng nhập, đăng xuất email/mật khẩu; đặt lại mật khẩu qua email | US-01 | GĐ1 |
| FR-02 | CRUD hồ sơ bé (tối đa 3/tài khoản): biệt danh, năm sinh, xưng hô, khả năng đọc, cài đặt giác quan | US-01, US-15 | GĐ1 |
| FR-03 | Xoá tài khoản xoá toàn bộ dữ liệu của tài khoản và các bé | — | GĐ1 |

### 3.2. Lịch trình & việc nhiều bước

| Mã | Yêu cầu | US | GĐ |
|---|---|---|---|
| FR-10 | Thư viện icon đóng gói trong app, có từ khoá tiếng Việt để tìm | US-02 | GĐ1 |
| FR-11 | CRUD lịch trình; mỗi mục là hoạt động đơn (icon + nhãn) hoặc liên kết tới một việc nhiều bước | US-02 | GĐ1 |
| FR-12 | Lưu lịch trình làm mẫu; áp dụng mẫu cho một ngày | US-02 | GĐ1 |
| FR-13 | CRUD việc nhiều bước (4–7 bước); trạng thái `draft` / `approved` | US-04 | GĐ1 |
| FR-14 | Mức gợi ý theo từng việc: `full` / `medium` / `low` | US-05 | GĐ1 |
| FR-15 | Ghi nhận hoàn thành từng mục lịch trình và từng lần làm xong việc (`activity_logs`) | US-03, US-05 | GĐ1 |

### 3.3. Câu chuyện xã hội

| Mã | Yêu cầu | US | GĐ |
|---|---|---|---|
| FR-20 | CRUD câu chuyện: tiêu đề, trang (1–2 câu + icon), câu hỏi kiểm tra hiểu; trạng thái `draft` / `approved` / `archived` | US-07, US-08 | GĐ2 |
| FR-21 | Trình đọc truyện chế độ trẻ: nút lật trang, TTS từng trang, câu hỏi cuối truyện | US-09 | GĐ2 |
| FR-22 | Nhắc đọc truyện bằng thông báo cục bộ theo thời điểm tình huống trừ thời gian nhắc trước | US-08 | GĐ2 |
| FR-23 | Ghi lượt đọc và kết quả trả lời câu hỏi | US-09 | GĐ2 |

### 3.4. Nhật ký & cảm xúc

| Mã | Yêu cầu | US | GĐ |
|---|---|---|---|
| FR-30 | CRUD quan sát: `occurred_at`, nơi, chuyện xảy ra, trước đó, sau đó, mức độ | US-10 | GĐ2 |
| FR-31 | Màn hình tuần: số quan sát theo ngày, theo khung giờ (sáng / trưa / chiều / tối), số hoạt động hoàn thành | US-11 | GĐ2 |
| FR-32 | Check-in của trẻ: loại (`emotion` / `body`), giá trị, thời điểm | US-12 | GĐ3 |
| FR-33 | Phụ huynh bật/tắt check-in và chọn các mục hiển thị | US-12 | GĐ3 |

### 3.5. Chế độ trẻ, thư giãn & giác quan

| Mã | Yêu cầu | US | GĐ |
|---|---|---|---|
| FR-40 | Chế độ trẻ theo hồ sơ bé; màn hình chính chỉ có: Lịch trình hôm nay, Truyện của con, (GĐ3) Gấu ơi con thấy…, Góc bình tĩnh, Trò chơi | US-06 | GĐ1 |
| FR-41 | Khoá thoát: giữ 3 giây + phép cộng tổng ≤ 20; chặn nút Back của Android trong chế độ trẻ | US-06 | GĐ1 |
| FR-42 | Áp dụng cài đặt giác quan của hồ sơ bé cho mọi màn hình chế độ trẻ | US-15 | GĐ1 |
| FR-43 | Góc thư giãn: thở theo gấu (nhịp chỉnh được), chạm bong bóng, âm thanh nền tuỳ chọn | US-13 | GĐ3 |
| FR-44 | Mini-game ghép cảm xúc | US-14 | GĐ3 |

### 3.6. AI (chi tiết tại `03-spec-ai.md`)

| Mã | Yêu cầu | US | GĐ |
|---|---|---|---|
| FR-50 | `breakdown-task`: nhận tên việc, ghi chú, tuổi, khả năng đọc; trả 4–7 bước (câu ≤ 8 từ + khoá icon) | US-04 | GĐ1 |
| FR-51 | `generate-story`: nhận tình huống, hành vi mong muốn, nơi, tuổi, xưng hô; trả tiêu đề, 6–10 trang, 2–3 câu hỏi | US-07 | GĐ2 |
| FR-52 | `summarize-week`: nhận quan sát, check-in, hoạt động của 7 ngày; trả mô tả ≤ 120 từ + 1–2 gợi ý | US-11 | GĐ2 |
| FR-53 | Mọi đầu ra AI là JSON kiểm tra bằng Zod; sai schema thử lại 1 lần, vẫn sai thì báo lỗi | US-04, 07, 11 | GĐ1 |
| FR-54 | LLM chỉ được chọn icon trong danh sách khoá icon gửi kèm; khoá không hợp lệ thay bằng icon mặc định và gắn cờ | US-04, 07 | GĐ1 |
| FR-55 | Kiểm tra tự động sau khi sinh (độ dài câu, số bước/trang, từ cấm, câu mang tính đe doạ/phán xét); kết quả hiện thành checklist cho phụ huynh khi duyệt | US-08 | GĐ1 |
| FR-56 | Nội dung AI luôn tạo ở trạng thái `draft`, có nhãn "AI soạn"; chỉ `approved` mới hiện ở chế độ trẻ | US-04, 08 | GĐ1 |
| FR-57 | Không gửi email, ID tài khoản, tên thật cho LLM; chỉ gửi biệt danh, tuổi, xưng hô | — | GĐ1 |
| FR-58 | Giới hạn 20 lượt gọi AI / tài khoản / ngày (`ai_usage`) | — | GĐ1 |
| FR-59 | Nút "Nội dung không phù hợp" khi duyệt: ghi phản hồi (`ai_feedback`) để nhóm cải thiện prompt | US-04, 08 | GĐ1 |

### 3.7. Backend, đồng bộ & xuất dữ liệu

| Mã | Yêu cầu | US | GĐ |
|---|---|---|---|
| FR-60 | Lưu nội dung đã duyệt và icon xuống SQLite để dùng offline | US-17 | GĐ2 |
| FR-61 | Hàng đợi thao tác offline (hoàn thành, lượt đọc, quan sát, check-in); đồng bộ khi có mạng | US-17 | GĐ2 |
| FR-62 | Xuất PDF lịch trình / việc / truyện / nhật ký; chia sẻ qua share sheet | US-16 | GĐ3 |
| FR-63 | Dữ liệu của bé đồng bộ khi đăng nhập trên máy khác | — | GĐ2 |

---

## 4. Yêu cầu phi chức năng — 4 trụ cột chất lượng

### 4.1. Hiệu năng & pin

| Mã | Yêu cầu | Cách đo |
|---|---|---|
| NFR-01 | Mở chế độ trẻ và hiển thị lịch trình hôm nay < 1 giây (dữ liệu từ máy) | Đo trên máy thật tầm trung |
| NFR-02 | `breakdown-task` ≤ 15 giây, `generate-story` ≤ 20 giây, `summarize-week` ≤ 20 giây; có skeleton khi chờ | Log Edge Function |
| NFR-03 | Không chạy nền; thông báo nhắc dùng lịch cục bộ của hệ điều hành | Rà mã, Android Battery usage |
| NFR-04 | Hoạt ảnh chạy ≥ 50 fps trên máy tầm trung; tắt hẳn khi cài đặt chuyển động = tắt | Perf monitor |

### 4.2. Chế độ ngoại tuyến

| Mã | Yêu cầu | Cách đo |
|---|---|---|
| NFR-05 | Toàn bộ chế độ trẻ dùng được không cần mạng với nội dung đã duyệt | Kịch bản ở `05` |
| NFR-06 | Thao tác offline không mất khi đóng app; đồng bộ khi có mạng | Kịch bản ở `05` |

### 4.3. Trải nghiệm & tiếp cận giác quan

| Mã | Yêu cầu | Cách đo |
|---|---|---|
| NFR-07 | Không tự phát âm thanh/video; không nhấp nháy (> 3 lần/giây); không âm báo lỗi trong chế độ trẻ | Checklist `04` |
| NFR-08 | Vùng chạm chế độ trẻ ≥ 64 dp, phần phụ huynh ≥ 48 dp; chữ luôn đi kèm icon trong chế độ trẻ | Checklist `04` |
| NFR-09 | Bố cục chế độ trẻ cố định giữa các màn hình (nút Xong, nút loa, nút về cùng vị trí) | Rà theo `04` |
| NFR-10 | Tương phản chữ ≥ 4.5:1 với nền màu dịu; nút có `accessibilityLabel` | Checklist `04` |
| NFR-11 | Ngôn ngữ trong chế độ trẻ: câu ngắn, cụ thể, khẳng định; không dùng thành ngữ, ẩn dụ | Rà nội dung |
| NFR-12 | Android 10 (API 29) trở lên; màn hình 360–430 dp và máy tính bảng 7–10 inch (dọc) | Emulator, máy thật |

### 4.4. Bảo mật, quyền riêng tư & an toàn nội dung

| Mã | Yêu cầu | Cách đo |
|---|---|---|
| NFR-13 | TLS cho mọi kết nối; key LLM chỉ ở Supabase Secrets | Tìm chuỗi trong APK |
| NFR-14 | RLS: phụ huynh chỉ đọc/ghi dữ liệu của chính mình và các bé của mình | SQL test RLS |
| NFR-15 | Tối thiểu dữ liệu trẻ em: không ảnh, không giọng nói, không vị trí, không tên thật; app không xin quyền camera, micro, vị trí | Rà `app.json`, rà mã |
| NFR-16 | Màn hình đồng ý khi đăng ký: giải thích dữ liệu nào được lưu, dữ liệu nào gửi tới AI, cách xoá | Rà giao diện |
| NFR-17 | Tuyên bố trong app và báo cáo: app không chẩn đoán, không thay thế can thiệp chuyên môn | Rà giao diện |
| NFR-18 | Đạt ngưỡng chấm bộ đánh giá AI (`03` mục đánh giá) trước khi demo | Bảng chấm |

---

## 5. Use Case

### 5.1. Danh sách

| Mã | Tên | Tác nhân | Giai đoạn |
|---|---|---|---|
| UC01 | Đăng ký / đăng nhập | A1 | GĐ1 |
| UC02 | Quản lý hồ sơ bé & cài đặt giác quan | A1 | GĐ1 |
| UC03 | Tạo / sửa lịch trình | A1 | GĐ1 |
| UC04 | Tạo việc nhiều bước bằng AI | A1, A3 | GĐ1 |
| UC05 | Vào / thoát chế độ trẻ | A1, A2 | GĐ1 |
| UC06 | Trẻ làm theo lịch trình | A2 | GĐ1 |
| UC07 | Trẻ làm việc theo từng bước | A2 | GĐ1 |
| UC08 | Tạo câu chuyện xã hội bằng AI | A1, A3 | GĐ2 |
| UC09 | Duyệt & đặt nhắc câu chuyện | A1 | GĐ2 |
| UC10 | Trẻ đọc truyện & trả lời câu hỏi | A2 | GĐ2 |
| UC11 | Ghi quan sát | A1 | GĐ2 |
| UC12 | Xem tuần & AI tóm tắt tuần | A1, A3 | GĐ2 |
| UC13 | Đồng bộ offline | A1, A2 | GĐ2 |
| UC14 | Trẻ check-in cảm xúc/cảm giác | A2 | GĐ3 |
| UC15 | Trẻ dùng góc thư giãn | A2 | GĐ3 |
| UC16 | Trẻ chơi mini-game cảm xúc | A2 | GĐ3 |
| UC17 | Xuất PDF | A1, A4 | GĐ3 |

### 5.2. Đặc tả chi tiết

#### UC04 — Tạo việc nhiều bước bằng AI

| Thuộc tính | Nội dung |
|---|---|
| Tác nhân | Phụ huynh (A1), LLM (A3) |
| Tiền điều kiện | Đã đăng nhập; có ít nhất 1 hồ sơ bé; có mạng; còn hạn mức AI |
| Hậu điều kiện | Việc được lưu `draft` hoặc `approved` |
| Luồng chính | 1. Phụ huynh chọn "Việc mới", nhập tên việc và ghi chú (tuỳ chọn), bấm "AI gợi ý bước".<br>2. App kiểm tra mạng (fail-fast), hiện skeleton, gọi `breakdown-task` với `child_id`, tên việc, ghi chú.<br>3. Server lấy tuổi, khả năng đọc của bé; gắn danh sách khoá icon; gọi LLM.<br>4. Server kiểm tra schema và các luật tự động, lưu `tasks` (`draft`, `source = ai`) kèm `flags`.<br>5. App hiện các bước, nhãn "AI soạn" và checklist.<br>6. Phụ huynh sửa nếu cần, chọn mức gợi ý, bấm "Duyệt".<br>7. Việc chuyển `approved`, có thể thêm vào lịch trình. |
| Luồng thay thế | 1a. Tự tạo thủ công: bỏ qua bước 2–5.<br>6a. "Tạo lại": quay lại bước 2 (tính thêm 1 lượt).<br>6b. "Nội dung không phù hợp": chọn lý do, ghi `ai_feedback`. |
| Ngoại lệ | E1. Mất mạng: báo "Cần kết nối mạng để dùng AI".<br>E2. Hết hạn mức: báo số lượt còn lại = 0, gợi ý tạo thủ công.<br>E3. Lỗi/timeout 15 giây hoặc sai schema 2 lần: báo "AI đang bận, thử lại sau hoặc tạo thủ công". |

#### UC05 — Vào / thoát chế độ trẻ

| Thuộc tính | Nội dung |
|---|---|
| Tác nhân | Phụ huynh (A1), Trẻ (A2) |
| Tiền điều kiện | Có ít nhất 1 hồ sơ bé |
| Luồng chính | 1. Phụ huynh bấm "Đưa máy cho bé", chọn hồ sơ.<br>2. App áp dụng cài đặt giác quan của bé, mở màn hình chính chế độ trẻ.<br>3. Trẻ sử dụng.<br>4. Phụ huynh giữ nút khoá góc trên 3 giây.<br>5. App hiện phép cộng; phụ huynh nhập đúng.<br>6. App về phần phụ huynh. |
| Luồng thay thế | 4a. Nhả tay trước 3 giây: không có gì xảy ra.<br>5a. Nhập sai: phép tính mới, không thông báo lỗi bằng âm thanh. |
| Ngoại lệ | E1. Trẻ bấm nút Back hệ thống: bị chặn trong chế độ trẻ. |

#### UC06 + UC07 — Trẻ làm theo lịch trình và từng bước

| Thuộc tính | Nội dung |
|---|---|
| Tác nhân | Trẻ (A2) |
| Tiền điều kiện | Đang ở chế độ trẻ; hôm nay có lịch trình đã lưu |
| Hậu điều kiện | Các mục hoàn thành được ghi `activity_logs` |
| Luồng chính | 1. Trẻ mở "Lịch trình hôm nay"; việc hiện tại nổi bật.<br>2. Nếu việc là hoạt động đơn: trẻ chạm "Xong", gấu khen, chuyển việc tiếp theo.<br>3. Nếu việc có nhiều bước: mở màn hình từng bước theo mức gợi ý.<br>4. Trẻ chạm "Xong" từng bước; bước cuối thì gấu khen và quay về lịch trình.<br>5. Hết lịch trình: màn hình khen. |
| Luồng thay thế | 3a. Mức gợi ý đầy đủ: trẻ chạm loa để nghe bước.<br>1a. Không có lịch trình hôm nay: gấu nói "Hôm nay chưa có lịch, con hỏi bố mẹ nhé". |
| Ngoại lệ | E1. Offline: mọi thứ hoạt động; log xếp hàng đồng bộ sau. |

#### UC08 + UC09 — Tạo, duyệt và đặt nhắc câu chuyện xã hội

| Thuộc tính | Nội dung |
|---|---|
| Tác nhân | Phụ huynh (A1), LLM (A3) |
| Tiền điều kiện | Đã đăng nhập; có mạng; còn hạn mức AI |
| Hậu điều kiện | Truyện `approved` trong thư viện của bé; có thông báo nhắc nếu đặt |
| Luồng chính | 1. Phụ huynh chọn "Truyện mới", nhập tình huống, hành vi mong muốn, nơi (tuỳ chọn).<br>2. App kiểm tra: nếu hành vi mong muốn chứa nhiều hành vi (có "và", dấu phẩy nối nhiều động từ) thì gợi ý tách thành nhiều truyện.<br>3. App gọi `generate-story`; server gắn biệt danh, tuổi, xưng hô, danh sách khoá icon và các ràng buộc; gọi LLM.<br>4. Server kiểm tra schema và luật tự động, lưu `draft` kèm `flags`.<br>5. App hiện bản xem trước như trẻ thấy, nhãn "AI soạn" và checklist duyệt.<br>6. Phụ huynh sửa nếu cần, bấm "Duyệt".<br>7. Phụ huynh đặt ngày giờ tình huống và thời gian nhắc trước; app đặt thông báo cục bộ. |
| Luồng thay thế | 6a. "Tạo lại" / "Nội dung không phù hợp" như UC04.<br>7a. Bỏ qua đặt nhắc. |
| Ngoại lệ | Như UC04 (timeout 20 giây). |

#### UC10 — Trẻ đọc truyện & trả lời câu hỏi

| Thuộc tính | Nội dung |
|---|---|
| Tác nhân | Trẻ (A2), thường cùng phụ huynh |
| Tiền điều kiện | Có truyện `approved` |
| Hậu điều kiện | Ghi `story_reads` (thời điểm, số trang đã xem, kết quả câu hỏi) |
| Luồng chính | 1. Trẻ mở "Truyện của con", chọn truyện (truyện có nhắc sắp tới hiện đầu tiên).<br>2. Mỗi trang: icon lớn, 1–2 câu; nút loa đọc trang; nút "Tiếp".<br>3. Hết trang: câu hỏi chọn icon.<br>4. Trả lời xong: gấu khen, quay lại thư viện. |
| Luồng thay thế | 3a. Chọn sai: "Thử lại nhé", lựa chọn sai mờ đi; sau 2 lần sai thì đánh dấu đáp án đúng.<br>2a. Trẻ thoát giữa chừng: lưu số trang đã xem. |

#### UC11 + UC12 — Ghi quan sát và xem tóm tắt tuần

| Thuộc tính | Nội dung |
|---|---|
| Tác nhân | Phụ huynh (A1), LLM (A3) |
| Tiền điều kiện | Đã đăng nhập |
| Hậu điều kiện | Quan sát được lưu; tóm tắt tuần lưu theo `(child_id, week_start)` |
| Luồng chính | 1. Phụ huynh bấm "Ghi nhanh", nhập ít nhất "chuyện gì xảy ra", lưu.<br>2. Phụ huynh mở "Tuần này": xem biểu đồ và số liệu.<br>3. Bấm "AI tóm tắt tuần".<br>4. App gọi `summarize-week`; server lấy quan sát, check-in, hoạt động 7 ngày; thay biệt danh bằng "bé"; gọi LLM.<br>5. Server kiểm tra luật (không có từ chẩn đoán, không khẳng định nguyên nhân), lưu `weekly_summaries`.<br>6. App hiện tóm tắt, nhãn AI, dòng lưu ý tham khảo. |
| Luồng thay thế | 1a. Offline: lưu SQLite, đồng bộ sau.<br>3a. < 3 quan sát: nút bị mờ, ghi "Cần ít nhất 3 ghi chép trong tuần".<br>3b. Đã có tóm tắt và dữ liệu không đổi: hiện bản cũ, không gọi AI. |
| Ngoại lệ | Như UC04. |
