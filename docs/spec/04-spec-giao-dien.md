# Emotion Buddy — 04. Đặc tả giao diện (UI/UX)

Phiên bản 1.1 — 11/11/2026 (1.1: khớp với mockup sau 2 vòng rà visual — trạng thái chọn, nhãn AI gộp, khung trẻ luôn có nút chính, token chữ). Tham chiếu: `01-yeu-cau.md` (US, NFR-07→12), `02-thiet-ke-he-thong.md` §1–2, `03-spec-ai.md` §2 (nhãn) và §7 (checklist duyệt). Mockup: canvas "Emotion Buddy — Mockup GĐ1" (https://claude.ai/artifact/9GBNXKYxFi1BqdGFzyKyku) — đã vẽ 19 màn ở mục 2, chưa vẽ P0, P1, P3–P6.

---

## 1. Kiến trúc thông tin và luồng màn hình

Ứng dụng có **hai nhánh tách biệt**:
- **Nhánh phụ huynh** `(parent)`: 4 tab, cần đăng nhập.
- **Nhánh chế độ trẻ** `(child)`: stack toàn màn hình, không thanh tab, chỉ thoát qua `ParentGate`.

```mermaid
flowchart LR
  subgraph AUTH[Xác thực]
    SI[P0 Đăng nhập / Đăng ký] --> CS[P1 Đồng ý dữ liệu]
  end
  subgraph PARENT[Nhánh phụ huynh - 4 tab]
    T1[P2 Hôm nay]
    T2[P3 Thư viện]
    T3[P4 Nhật ký]
    T4[P5 Cài đặt]
  end
  CS --> T1
  T1 --> OBS[P10 Ghi nhanh quan sát]
  T1 --> SCH[P6 Sửa lịch trình]
  T2 --> SCH
  T2 --> TK[P7 Tạo / duyệt việc]
  T2 --> SN[P8 Tạo truyện]
  SN --> SR[P9 Duyệt truyện + đặt nhắc]
  T2 --> SR
  T3 --> OBS
  T3 --> WK[P11 Tuần + AI tóm tắt]
  T4 --> CH[P12 Hồ sơ bé & giác quan]
  SCH --> IP[Sheet chọn icon]
  TK --> IP
  SR --> IP
  T2 --> PDF[Sheet xuất PDF]
  T3 --> PDF
  T1 -->|Đưa máy cho bé| C1
  subgraph CHILD[Nhánh chế độ trẻ - toàn màn hình]
    C1[C1 Trang chính]
    C1 --> C2[C2 Lịch trình hôm nay]
    C2 --> C3[C3 Từng bước]
    C1 --> C4[C4 Truyện của con]
    C4 --> C5[C5 Đọc truyện]
    C1 --> C6[C6 Con thấy thế nào]
    C1 --> C7[C7 Góc bình tĩnh]
    C1 --> C8[C8 Trò chơi]
  end
  C1 -.->|ParentGate| T1
```

## 2. Danh sách màn hình

### 2.1. Nhánh phụ huynh

| # | Màn hình | Route (Expo Router) | Nội dung chính | US | GĐ |
|---|---|---|---|---|---|
| P0 | Đăng nhập / Đăng ký | `app/(auth)/sign-in.tsx`, `sign-up.tsx` | Email, mật khẩu, quên mật khẩu | US-01 | GĐ1 |
| P1 | Đồng ý dữ liệu | `app/(auth)/consent.tsx` | Dữ liệu được lưu, dữ liệu gửi AI, cách xoá; tuyên bố "không chẩn đoán, không thay can thiệp"; nút "Tôi đồng ý" | NFR-16, 17 | GĐ1 |
| P2 | Hôm nay (tab) | `app/(parent)/(tabs)/index.tsx` | Chọn bé · lịch trình hôm nay (sửa nhanh / áp dụng mẫu) · truyện có nhắc sắp tới · nút lớn **Đưa máy cho bé** · nút nổi **Ghi nhanh** | US-02, 06, 10 | GĐ1 |
| P3 | Thư viện (tab) | `app/(parent)/(tabs)/library.tsx` | Segmented: Việc / Truyện / Lịch mẫu; huy hiệu "Nháp" / "Đã duyệt"; nút tạo mới (AI hoặc thủ công) | US-02, 04, 07 | GĐ1 (Truyện GĐ2) |
| P4 | Nhật ký (tab) | `app/(parent)/(tabs)/journal.tsx` | Danh sách quan sát theo ngày; lối vào "Tuần này"; xuất PDF | US-10, 11, 16 | GĐ2 |
| P5 | Cài đặt (tab) | `app/(parent)/(tabs)/settings.tsx` | Hồ sơ các bé · tài khoản · trạng thái đồng bộ ("N mục chưa đồng bộ") · lượt AI còn lại hôm nay · Giới thiệu (nguồn icon, tuyên bố) · xoá tài khoản | US-01, 15, 17 | GĐ1 |
| P6 | Sửa lịch trình | `app/(parent)/schedule/[id].tsx` | Danh sách 2–12 mục kéo thả; thêm hoạt động (icon + nhãn) hoặc chọn việc đã duyệt; giờ tuỳ chọn; lưu mẫu | US-02 | GĐ1 |
| P7 | Tạo / duyệt việc | `app/(parent)/task/[id].tsx` (`new` khi tạo) | Ô tên việc + ghi chú → "AI gợi ý bước" hoặc tự thêm; danh sách bước sửa được; mức gợi ý; checklist duyệt; Duyệt / Tạo lại / Không phù hợp | US-04 | GĐ1 |
| P8 | Tạo truyện | `app/(parent)/story/new.tsx` | Tình huống, hành vi mong muốn, nơi; cảnh báo "một hành vi"; "AI soạn truyện" hoặc "Tự viết" | US-07 | GĐ2 |
| P9 | Duyệt truyện | `app/(parent)/story/[id].tsx` | Tab **Xem như bé** (lật trang) / **Sửa** (danh sách trang, câu hỏi) · checklist duyệt · đặt nhắc (ngày giờ + nhắc trước 15/30/60 phút) | US-08 | GĐ2 |
| P10 | Ghi nhanh quan sát | `app/(parent)/observation/[id].tsx` (modal) | Thời điểm (mặc định bây giờ) · nơi (4 chip) · chuyện gì xảy ra* · trước đó · sau đó · mức độ (3 chip) | US-10 | GĐ2 |
| P11 | Tuần | `app/(parent)/week.tsx` | Hàng chọn tuần (‹ khoảng ngày ›, "Tuần sau" mờ ở tuần hiện tại) · dải 3 số liệu · biểu đồ cột theo ngày · biểu đồ theo khung giờ · nút "AI tóm tắt tuần" · thẻ tóm tắt (mô tả, quy luật kèm liên kết ghi chép, gợi ý) | US-11 | GĐ2 |
| P12 | Hồ sơ bé & giác quan | `app/(parent)/child/[id].tsx` | Biệt danh, năm sinh, xưng hô, khả năng đọc · âm thanh · chuyển động · cỡ chữ · tốc độ đọc · check-in (bật/tắt, chọn mục) · nhịp thở · âm thanh góc bình tĩnh · nút **Thử như bé** | US-01, 12, 13, 15 | GĐ1 (check-in, thở GĐ3) |
| — | Sheet chọn icon | component `IconPicker` | Ô tìm tiếng Việt, lưới icon theo nhóm, icon dùng gần đây | US-02, 04, 08 | GĐ1 |
| — | Sheet xuất PDF | component `ExportSheet` | Chọn một hoặc nhiều loại (lịch trình / việc / truyện / nhật ký; ô đã chọn có ✓), khoảng ngày, tích "kèm tóm tắt AI", tóm tắt "File gồm…" | US-16 | GĐ3 |

### 2.2. Nhánh chế độ trẻ

| # | Màn hình | Route | Nội dung chính | US | GĐ |
|---|---|---|---|---|---|
| C1 | Trang chính | `app/(child)/index.tsx` | Gấu chào (bong bóng lời chào có nút loa 64 dp); 2–5 ô lớn **ngang hàng, không ô nào nổi bật mặc định**: **Hôm nay**, **Truyện**, (GĐ3) **Con thấy thế nào**, **Bình tĩnh**, **Trò chơi** — ô ẩn nếu tính năng tắt hoặc chưa có nội dung. Không có nút Về và vùng dưới | US-06 | GĐ1 |
| C2 | Lịch trình hôm nay | `app/(child)/schedule.tsx` | Thẻ lớn việc hiện tại; thẻ nhỏ việc tiếp theo; dải chấm tiến độ; nút **Xong** | US-03 | GĐ1 |
| C3 | Từng bước | `app/(child)/task/[id].tsx` | Một bước/màn hình: icon lớn, chữ (theo mức gợi ý), nút loa (mức đầy đủ), nút **Xong**; chấm tiến độ | US-05 | GĐ1 |
| C4 | Truyện của con | `app/(child)/stories.tsx` | Lưới bìa truyện (icon trang 1 + tiêu đề); truyện có nhắc hôm nay lên đầu, có viền nổi bật | US-09 | GĐ2 |
| C5 | Đọc truyện | `app/(child)/story/[id].tsx` | Icon lớn, 1–2 câu, chấm tiến độ, vùng dưới **[Lùi] [loa] [Tiếp]**; cuối truyện: câu hỏi chọn icon (đếm "Câu hỏi 1 / 2"), nút **Tiếp** mờ tới khi trả lời đúng | US-09 | GĐ2 |
| C6 | Con thấy thế nào | `app/(child)/checkin.tsx` | Lưới tối đa 9 ô: 4 cảm xúc (nền màu cảm xúc) + 4 cảm giác cơ thể (nền trắng) + "Không biết" (viền nét đứt); dòng "Chọn một hình" dưới tiêu đề; nút **Xong**; gấu phản hồi trung tính | US-12 | GĐ3 |
| C7 | Góc bình tĩnh | `app/(child)/calm.tsx` | 2 lựa chọn: **Thở cùng gấu**, **Bong bóng**; vùng dưới: nút âm thanh nền (vị trí loa, nếu phụ huynh đã chọn) + **Xong** | US-13 | GĐ3 |
| C8 | Trò chơi | `app/(child)/game.tsx` | Ghép khuôn mặt với tên cảm xúc; khuôn mặt nét `primary` trên nền trung tính (không tô màu cảm xúc để khỏi lộ đáp án); 4 lựa chọn có chấm màu + chữ; nút **Tiếp** mờ tới khi trả lời đúng; không đồng hồ, không điểm | US-14 | GĐ3 |
| — | Khen | component `PraiseOverlay` | Gấu khen ≤ 2 giây theo cài đặt chuyển động/âm thanh; câu khen cụ thể ("Con đã đánh răng xong!") | US-03, 05 | GĐ1 |
| — | ParentGate | component `ParentGate` | Nút khoá nhỏ góc trên phải → giữ 3 giây (vòng tiến độ) → phép cộng 2 số tổng ≤ 20, bàn phím số | US-06 | GĐ1 |

**Artboard đã vẽ (19):** GĐ1 — C1, C2, C3, PraiseOverlay, ParentGate, P2, P7, P12 · GĐ2 — C4, C5 (trang), C5 (câu hỏi), P8, P9, P10, P11 · GĐ3 — C6, C7, C8, ExportSheet. Chưa vẽ: P0, P1, P3–P6 (màn danh sách/biểu mẫu chuẩn).

## 3. Bố cục chuẩn

### 3.1. Khung cố định của chế độ trẻ (NFR-09)

Mọi màn hình C2–C8 dùng chung khung 3 vùng; nút luôn ở **cùng vị trí**:

```
┌─────────────────────────────────────┐
│ [⌂ Về]                       [🔒]   │  Vùng trên (64 dp): Về trang chính (trái), khoá ParentGate (phải, nhỏ, mờ)
├─────────────────────────────────────┤
│                                     │
│          ┌───────────────┐          │
│          │               │          │  Vùng nội dung: icon/hình lớn (≥ 40% chiều cao),
│          │     ICON      │          │  1–2 dòng chữ bên dưới, căn giữa
│          │               │          │
│          └───────────────┘          │
│        Chải răng hàm trên           │
│              ● ● ○ ○ ○              │  Chấm tiến độ (không dùng số)
├─────────────────────────────────────┤
│ [🔊]                     [ Xong ✓ ] │  Vùng dưới (≥ 88 dp): loa (trái, nếu có), hành động chính (phải, rộng)
└─────────────────────────────────────┘
```

- **Vùng dưới luôn có nút hành động chính** ở bên phải (Xong / Tiếp / Bắt đầu / Tiếp tục). Khi chưa dùng được (chưa trả lời câu hỏi ở C5, C8) thì nút **mờ** (`primarySoft`, chữ `muted`), **không ẩn** — để vị trí không đổi.
- Nút loa 80 × 80 dp bên trái; ở C7 vị trí này là nút âm thanh nền.
- C5 (đọc truyện): vùng dưới là **[◀ Lùi] [🔊] [Tiếp ▶]**, nút Tiếp ở vị trí của nút Xong.
- C1 (trang chính) là ngoại lệ: chỉ có nút khoá ở vùng trên, không có nút Về và vùng dưới; loa nằm trong bong bóng lời chào.
- Không có vuốt để chuyển trang/bước (tránh chạm nhầm); chỉ dùng nút.
- Nút Về ở C3 quay lại C2, không mất tiến độ bước.

### 3.2. C2 — Lịch trình hôm nay

```
┌─────────────────────────────────────┐
│ [⌂]          Hôm nay          [🔒]  │
├─────────────────────────────────────┤
│  ┌───────────────────────────────┐  │
│  │  BÂY GIỜ                      │  │
│  │        [ icon lớn ]           │  │
│  │        Ăn sáng                │  │
│  └───────────────────────────────┘  │
│  Tiếp theo:  [icon nhỏ] Đánh răng   │
│  ✓ ✓ ● ○ ○ ○                        │  Việc đã xong có dấu ✓ (không chỉ đổi màu)
├─────────────────────────────────────┤
│                         [ Xong ✓ ]  │  Việc nhiều bước: nút là [ Bắt đầu ▶ ] → mở C3
└─────────────────────────────────────┘
```

### 3.3. P7 / P9 — Màn hình duyệt (theo `03` §7)

```
┌─────────────────────────────────────┐
│ ←  Việc: Đánh răng                  │
│ [✦ AI soạn · 1 bước cần bạn xem     │  Một nhãn duy nhất = nhãn AI + trạng thái kiểm tra
│    trước khi duyệt]                 │  tự động (03 §2); không có thanh tóm tắt cờ riêng
├─────────────────────────────────────┤
│ 1 [icon] Lấy bàn chải và kem  ⚠    │  Cờ hiện ngay dưới bước (nền warnBg):
│   Bước này có thể gồm nhiều         │  [Sửa] [Đã xem, giữ nguyên]
│   hành động, nên tách ra            │
│ 2 [icon] Bóp kem bằng hạt đậu       │  Mỗi bước: chạm chữ để sửa, chạm icon để đổi,
│ …                                   │  giữ-kéo để đổi thứ tự, vuốt trái để xoá
│ [+ Thêm bước]                       │
├─────────────────────────────────────┤
│ Mức gợi ý cho bé: [Đầy đủ] Vừa  Ít  │  Ô chọn: nền primarySoft + viền 2 dp primary
│ ─────────────────────────────────── │
│ Tự kiểm trước khi duyệt             │  Chữ thường (muted), phân cách bằng đường kẻ,
│ • Đúng cách nhà mình làm? …         │  không hộp màu; không bắt buộc tick
├─────────────────────────────────────┤
│ [Tạo lại]          [🔒 Duyệt]       │  Duyệt mờ + biểu tượng khoá cho tới khi đủ điều kiện
│ Xử lý 1 cảnh báo để duyệt           │  Dòng lý do (muted) + liên kết
│              Nội dung không phù hợp │  "Nội dung không phù hợp" (không xuống dòng)
└─────────────────────────────────────┘
```

**P9** thêm tab **Xem như bé · 5/8** / **Sửa** (Xem như bé dùng lại component C5, đếm số trang đã xem); nút Duyệt chỉ bật khi đã xem hết trang và xử lý hết cờ `warn` (dòng lý do: "Xem hết 8 trang ở "Xem như bé" để duyệt"). Cờ `info` không chặn duyệt, hiện thành một dòng `infoText` ngay trên danh sách trang. Bên dưới là mục **Nhắc đọc trước tình huống** (ngày, giờ, nhắc trước 15/30/60 phút).

## 4. Trạng thái bắt buộc của mỗi màn hình

| Trạng thái | Nhánh phụ huynh | Chế độ trẻ |
|---|---|---|
| Đang tải | Skeleton giữ bố cục; AI: skeleton danh sách bước/trang + dòng "AI đang soạn, khoảng 10–20 giây" | Không có (đọc dữ liệu trên máy, < 1 giây); nếu chưa có dữ liệu thì xem "Trống" |
| Trống | Câu ngắn + hành động: "Chưa có việc nào. Tạo việc đầu tiên với AI hoặc tự thêm bước." | Gấu nói câu trung tính: "Hôm nay chưa có lịch, con hỏi bố mẹ nhé." Không hiện nút dẫn ra ngoài |
| Lỗi | Thông báo ngắn + "Thử lại"; lỗi AI theo bảng mã lỗi `02` §6.2; luôn có lối "Tạo thủ công" | **Không hiển thị lỗi kỹ thuật, không âm báo.** Thiếu icon → `placeholder`; nội dung hỏng → ẩn mục đó |
| Offline | Banner mỏng: "Đang ngoại tuyến · bạn vẫn ghi được quan sát"; nút AI và nút tạo/sửa nội dung mờ, ghi "Cần kết nối mạng" | Không hiển thị gì khác biệt |
| Chưa đăng nhập | Về P0 | Không áp dụng (chỉ vào được từ phụ huynh) |
| Chưa cấp quyền thông báo | Giải thích một dòng trước khi xin; từ chối thì ghi "Nhắc sẽ hiện trong app thay vì thông báo" | Không áp dụng |
| Hết lượt AI | "Bạn đã dùng hết 20 lượt AI hôm nay" + "Tạo thủ công" | Không áp dụng |

## 5. Hệ thống thiết kế

### 5.1. Màu

Nguyên tắc: nền ấm nhạt, ít bão hoà, một màu chính; **không** dùng đỏ tươi, không gradient, không màu neon. Tỉ lệ tương phản đã tính theo công thức WCAG.

| Token | Giá trị | Dùng cho | Tương phản |
|---|---|---|---|
| `bg` | `#F7F5F0` | Nền chung | — |
| `surface` | `#FFFFFF` | Thẻ, sheet | — |
| `ink` | `#2B2D33` | Chữ chính | 12.6:1 trên `bg` |
| `muted` | `#5E6470` | Chữ phụ, metadata | 5.5:1 trên `bg` |
| `line` | `#E8E2D6` | Đường kẻ, viền ô | — |
| `primary` | `#2F6B62` | **Chỉ** nút hành động chính (chữ trắng), liên kết, icon, biểu đồ, viền ô đang chọn | Chữ trắng 6.2:1; trên `bg` 5.7:1 |
| `primarySoft` | `#DDEBE8` | Nền ô đang chọn (cả hai nhánh), nút chính bị mờ, nền nút loa ở C1 | `ink` 11.2:1; `primary` 5.0:1; `muted` 4.8:1 |
| `done` | `#3D7347` | Dấu ✓ đã xong (luôn kèm icon ✓) | Chữ trắng 5.6:1 |
| `doneSoft` | `#CFE3C6` | Nền thẻ đã xong | `ink` 10.1:1 |
| `warnText` / `warnBg` | `#8A5A00` / `#FBEFD5` | Cờ `warn`, nhãn "AI soạn" | 5.2:1 |
| `infoText` / `infoBg` | `#3A5A8C` / `#E3EBF6` | Cờ `info`, gợi ý | 5.8:1 |
| `danger` | `#A33A3A` | **Chỉ phụ huynh**: xoá, đăng xuất | Chữ trắng 6.5:1 |
| `bear` | `#C98B4A` | Trang trí (gấu, điểm nhấn), không dùng cho chữ | — |
| `emoHappy` / `emoSad` / `emoAngry` / `emoScared` | `#F2D27A` / `#9DB8D9` / `#E3A49A` / `#B9A6D6` | Nền ô cảm xúc ở C6, C8 (luôn kèm khuôn mặt + nhãn chữ) | `ink` ≥ 6.2:1 |

**Trạng thái chọn (cả hai nhánh):** nền `primarySoft` + viền 2 dp `primary` + chữ `ink` đậm 600; với chọn nhiều (sheet xuất PDF) thêm dấu ✓. **Không** tô kín `primary` cho ô đang chọn — màu đặc chỉ dành cho nút hành động chính, để mỗi màn hình chỉ có một điểm nhấn.

**Chế độ tối:** ngoài phạm vi MVP (ưu tiên thấp); bảng màu trên dùng chung cho cả hai nhánh.

### 5.2. Chữ

Font: **Lexend** (Google Fonts, giấy phép OFL), có bộ ký tự tiếng Việt, thiết kế hướng tới dễ đọc. Cài qua `@expo-google-fonts/lexend`, nhúng sẵn trong app (không tải lúc chạy). Phương án dự phòng: Atkinson Hyperlegible Next (bản 2025 mở rộng lên khoảng 150 ngôn ngữ — **cần kiểm tra hiển thị dấu tiếng Việt trước khi dùng**).

| Token | Weight | Cỡ / dòng (dp) | Dùng cho |
|---|---|---|---|
| `childTitle` | 600 | 28 / 36 | Tên việc hiện tại, tiêu đề truyện |
| `childBody` | 400 | 22 / 32 | Bước, câu truyện, nhãn ô ở C1 |
| `childLabel` | 500 | 18 / 24 | Nhãn lựa chọn, câu hướng dẫn phụ ("Chọn một hình") |
| `childButton` | 600 | 22 / 28 | Chữ trên nút hành động chính (Xong/Tiếp) và tiêu đề ở vùng trên (tên dài thì 20 / 28) |
| `h1` | 600 | 20 / 28 | Tiêu đề màn hình phụ huynh |
| `h2` | 600 | 18 / 24 | Tiêu đề mục |
| `body` | 400 | 16 / 24 | Nội dung phụ huynh |
| `small` | 400 | 14 / 20 | Metadata, thông điệp cờ |
| `label` | 500 | 13 / 18 | Nhãn chip, huy hiệu ("Nháp", "AI soạn"), chú thích dưới ô nhập, nhãn trục biểu đồ — **cỡ nhỏ nhất trong app** |

- `font_scale` của bé (1 / 2 / 3) nhân các token `child*` với **1.0 / 1.15 / 1.3**.
- Phụ huynh: tôn trọng cỡ chữ hệ thống (`allowFontScaling`). Chế độ trẻ: dùng `font_scale` của bé, giới hạn `maxFontSizeMultiplier = 1.3` để không vỡ khung cố định.
- Không chữ in hoa toàn bộ trong chế độ trẻ; không chữ nghiêng.

### 5.3. Khoảng cách, bo góc, độ nổi

- Lưới 4 dp; lề màn hình 16 dp (phụ huynh), 24 dp (trẻ).
- Bo góc: 8 dp (chip, ô nhập, nút chọn — kể cả chip ở P10), 12 dp (thẻ, nút phụ huynh), 20 dp (ô và nút chế độ trẻ). Nút chính chế độ trẻ cao 80 dp (≥ 72 dp).
- Phụ huynh: **tránh thẻ lồng thẻ**. Các nhóm trong một màn cài đặt/biểu mẫu (P12) phân tách bằng tiêu đề + đường kẻ `line`; số liệu nhiều ô (P11) gộp thành một dải chia cột; đoạn cần nhấn trong thẻ dùng vạch kẻ trái 3 dp thay vì hộp nền.
- Thanh trượt (tốc độ đọc) có nhãn hai đầu "Chậm" / "Nhanh" ngay dưới thanh.
- Chế độ trẻ **phẳng**: không đổ bóng, phân tách bằng màu nền và viền 2 dp `line`. Phụ huynh: bóng nhẹ chỉ cho bottom sheet.

### 5.4. Chuyển động và âm thanh (áp dụng `SensorySettings` của bé)

| Cài đặt | `off` | `reduced` (mặc định) | `normal` |
|---|---|---|---|
| Chuyển động | Gấu ảnh tĩnh; chuyển màn hình không hiệu ứng; thở cùng gấu dùng thanh tiến độ tĩnh đổi kích thước theo bước 1 giây | Chỉ fade ≤ 200 ms; gấu Lottie ở 1 trạng thái "khen" ngắn; bong bóng trôi chậm | Lottie đầy đủ (≤ 2 giây cho khen); chuyển màn hình trượt 250 ms |
| Âm thanh | Không âm nào | `low` (mặc định): âm khen 30% âm lượng | `medium`: 60% |

- Không âm nào tự phát khi mở màn hình; TTS chỉ chạy khi trẻ chạm loa.
- Không hiệu ứng nhấp nháy (> 3 lần/giây), không rung lắc, không confetti.
- Phụ huynh: nhánh phụ huynh tôn trọng cài đặt "giảm chuyển động" của hệ điều hành.

### 5.5. Component dùng chung

| Component | Nhánh | Mô tả |
|---|---|---|
| `Bear` | Trẻ | Gấu Lottie theo trạng thái (`hello`, `idle`, `praise`, `breatheIn`, `breatheOut`, `listen`); tự chuyển sang ảnh tĩnh khi chuyển động = `off` |
| `IconTile` | Cả hai | Icon + nhãn; kích thước `sm` (40), `md` (72), `lg` (160+) dp; `accessibilityLabel` = nhãn |
| `ChildFrame` | Trẻ | Khung 3 vùng cố định (§3.1); nút chính có trạng thái `disabled` (mờ, không ẩn) |
| `BigButton` | Trẻ | Nút ≥ 72 dp cao, chữ `childLabel` + icon |
| `ProgressDots` | Trẻ | Chấm tiến độ, chấm đã xong có ✓ |
| `StepCard`, `StoryPage` | Cả hai | Hiển thị một bước/trang; dùng lại ở P7/P9 (xem trước) và C3/C5 |
| `QuestionChoices` | Cả hai | 2–4 lựa chọn icon/chữ; sai thì mờ lựa chọn + "Thử lại nhé", sau 2 lần viền đáp án đúng; mở khoá nút Tiếp khi đúng |
| `PraiseOverlay` | Trẻ | Khen sau khi xong việc/bước/truyện |
| `ParentGate` | Trẻ | Giữ 3 giây + phép cộng |
| `AiLabel` | Phụ huynh | Nhãn AI theo `03` §2; ở màn duyệt gộp luôn trạng thái kiểm tra tự động |
| `FlagNotice` | Phụ huynh | Cờ `warn`/`info` + hành động "Sửa" / "Đã xem, giữ nguyên" |
| `ReviewChecklist` | Phụ huynh | Câu hỏi tự kiểm + nút Duyệt có điều kiện (khoá + dòng lý do); tóm tắt cờ nằm trong `AiLabel` |
| `IconPicker` | Phụ huynh | Bottom sheet tìm/chọn icon |
| `ChildSwitcher` | Phụ huynh | Chọn bé ở P2 |
| `ObservationForm` | Phụ huynh | Form P10 với nút chọn nhanh (bo 8 dp, cao 48 dp) |
| `WeekCharts` | Phụ huynh | Biểu đồ cột theo ngày và theo khung giờ dùng **react-native-gifted-charts** (chỉ cần `react-native-svg` và `expo-linear-gradient`, cài bằng `npx expo install`) |
| `SummaryCard` | Phụ huynh | Tóm tắt tuần: mô tả, quy luật (chạm để xem các ghi chép dẫn chứng), gợi ý (mở việc/truyện liên quan) |
| `Skeleton`, `EmptyState`, `OfflineBanner`, `ErrorNotice` | Phụ huynh | Trạng thái §4 |

*Chốt thư viện biểu đồ:* chọn react-native-gifted-charts thay vì Victory Native vì biểu đồ ở P11 đơn giản (2 biểu đồ cột tĩnh) và app đã dùng `react-native-svg` cho icon; Victory Native cần thêm Skia. Cập nhật `tech-stack.md` mục 3.1 tương ứng.

## 6. Tiêu chuẩn tiếp cận và nguyên tắc giác quan

### 6.1. Tiếp cận (Accessibility)

| # | Tiêu chí | Kiểm tra |
|---|---|---|
| A1 | Vùng chạm: chế độ trẻ ≥ 64 × 64 dp (nút chính ≥ 72 dp cao); phụ huynh ≥ 48 × 48 dp | Rà từng màn hình |
| A2 | Tương phản chữ ≥ 4.5:1 (bảng 5.1 đã tính) | Đối chiếu bảng màu |
| A3 | Mọi nút icon có `accessibilityLabel` tiếng Việt; `IconTile` đọc nhãn | TalkBack |
| A4 | Không truyền tải thông tin chỉ bằng màu: đã xong có ✓, cờ có biểu tượng ⚠/ⓘ, cảm xúc có khuôn mặt + chữ | Rà thiết kế |
| A5 | Chữ luôn đi kèm icon trong chế độ trẻ (trừ mức gợi ý "Ít" — chỉ icon, do phụ huynh chọn) | Rà C1–C8 |
| A6 | Tôn trọng cỡ chữ hệ thống (phụ huynh); `font_scale` (trẻ) không làm vỡ khung | Cỡ chữ lớn nhất + `font_scale` 3 |
| A7 | Bottom sheet đóng được bằng nút Back (phụ huynh); trong chế độ trẻ nút Back bị chặn | Thử trên máy |
| A8 | Hướng màn hình dọc cố định; hỗ trợ máy tính bảng 7–10 inch (nội dung giới hạn rộng 600 dp, căn giữa) | Emulator tablet |

### 6.2. Nguyên tắc giác quan (chế độ trẻ)

| # | Nguyên tắc | Kiểm tra |
|---|---|---|
| G1 | Không tự phát âm thanh, video hay TTS | Mở từng màn hình với âm lượng tối đa |
| G2 | Không nhấp nháy > 3 lần/giây, không rung lắc, không confetti | Rà hoạt ảnh |
| G3 | Bố cục cố định: Về, khoá, loa, Xong/Tiếp luôn cùng vị trí; nút chính chưa dùng được thì mờ chứ không ẩn (§3.1) | So sánh ảnh chụp C2–C8 (gồm C5 câu hỏi) |
| G4 | Mỗi màn hình một việc chính; tối đa 5 ô ở C1, 9 ô ở C6 | Đếm phần tử |
| G5 | Không đồng hồ đếm ngược, điểm số, xếp hạng, âm báo sai | Rà C2–C8 |
| G6 | Phản hồi khi sai nhẹ nhàng: mờ lựa chọn sai + "Thử lại nhé", không đỏ, không âm | Thử C5, C8 |
| G7 | Cài đặt `off` của chuyển động/âm thanh tắt **hoàn toàn** hiệu ứng tương ứng | Thử với từng mức |
| G8 | Màu nền dịu, không trắng chói toàn màn hình (dùng `bg`) | Rà thiết kế |

## 7. Nội dung và giọng văn

### 7.1. Chế độ trẻ

- Câu ngắn, xưng hô theo hồ sơ bé ("con", "bé"…), nói điều cụ thể đã làm.
- Khen cụ thể, không so sánh: "Con đã mặc áo xong!" thay vì "Giỏi nhất!".
- Không phủ định, không trách: "Thử lại nhé" thay vì "Sai rồi".
- Phản hồi check-in trung tính: "Cảm ơn con đã cho gấu biết." — không đánh giá cảm xúc là tốt/xấu.

| Ngữ cảnh | Câu mẫu |
|---|---|
| Chào (C1) | "Chào {xưng hô}! Hôm nay mình làm gì nhỉ?" |
| Khen bước/việc | "{Xưng hô} đã {tên việc} xong!" |
| Khen cả lịch trình | "{Xưng hô} đã làm xong lịch hôm nay!" |
| Hết truyện | "Mình đọc xong truyện rồi!" |
| Câu hỏi sai | "Thử lại nhé." |
| Check-in (C6) | "Con thấy thế nào?" · "Chọn một hình" |
| Trò chơi (C8) | "Bạn này đang thấy thế nào?" |
| Không có lịch | "Hôm nay chưa có lịch, {xưng hô} hỏi bố mẹ nhé." |
| Thở cùng gấu | "Hít vào… thở ra…" (chữ đổi theo nhịp, không đếm số) |

### 7.2. Nhánh phụ huynh

- Xưng "bạn", giọng tôn trọng, không phán xét; tránh thuật ngữ y khoa.
- Thông báo lỗi nói việc cần làm: "Cần kết nối mạng để dùng AI" thay vì "Network error".
- Mọi nội dung AI có nhãn theo `03` §2; tóm tắt tuần luôn kèm dòng "chỉ mang tính tham khảo, hãy trao đổi với chuyên viên".
- Màn hình P1 và mục Giới thiệu ở P5 có tuyên bố: "Emotion Buddy hỗ trợ phụ huynh chuẩn bị cho bé. Ứng dụng không chẩn đoán và không thay thế can thiệp của chuyên gia."
