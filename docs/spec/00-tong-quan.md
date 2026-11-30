# Emotion Buddy — 00. Tổng quan sản phẩm

| | |
|---|---|
| **Môn học** | Phát triển Ứng dụng trên Thiết bị Di động (CO3043) — Trường ĐH Bách Khoa, ĐHQG TP.HCM *(xác nhận lại)* |
| **Nhóm** | [Nhóm] · GVHD: [Tên GVHD] |
| **Thành viên** | [TÊN 1] ([MSSV]) · [TÊN 2] ([MSSV]) · [TÊN 3] ([MSSV]) |
| **Phiên bản** | 1.1 — 11/11/2026 |
| **Bộ tài liệu** | 00 Tổng quan · 01 Yêu cầu · 02 Thiết kế hệ thống · 03 Spec AI · 04 Spec giao diện · 05 Kế hoạch & kiểm thử · `tech-stack.md` |

**Thay đổi:**
- 1.1 (11/11/2026): khảo sát sản phẩm sơ bộ (§4); chọn LLM gói miễn phí (D10).
- 1.0 (10/11/2026): khởi tạo từ bản chốt ý tưởng. Bỏ toàn bộ hướng giám sát bằng camera/micro và phát hiện meltdown; chuyển sang công cụ hỗ trợ phụ huynh dựa trên các thực hành có bằng chứng (mục 3).

---

## 1. Đặt vấn đề — "Con cần biết trước điều gì sắp xảy ra"

Nhiều trẻ tự kỷ gặp khó khăn khi chuyển từ hoạt động này sang hoạt động khác, khi gặp tình huống mới (đi cắt tóc, đi khám răng, ngày đầu tới lớp) và khi phải tự làm một việc gồm nhiều bước (đánh răng, mặc áo). Các phương pháp hỗ trợ đã có bằng chứng như **lịch trình bằng hình**, **chia nhỏ việc** và **câu chuyện xã hội** đều cần người lớn chuẩn bị tài liệu riêng cho từng trẻ, việc này tốn thời gian.

Tại Việt Nam, đội ngũ chuyên gia can thiệp thiếu cả số lượng lẫn chất lượng; phụ huynh thường bận và ông bà, người chăm sóc gặp khó khi tương tác với trẻ. Phụ huynh cần một công cụ giúp **chuẩn bị nhanh** các tài liệu hỗ trợ đúng phương pháp và **dùng được hằng ngày** cùng con, đồng thời ghi lại quan sát để trao đổi với giáo viên, chuyên viên.

## 2. Giải pháp đề xuất

**Emotion Buddy** là ứng dụng Android giúp phụ huynh chuẩn bị cho trẻ tự kỷ trước các hoạt động hằng ngày và tình huống mới, bằng lịch trình bằng hình và câu chuyện xã hội do AI soạn nháp, phụ huynh duyệt. Bạn đồng hành của trẻ là một chú gấu hoạt hình.

**MVP giai đoạn 1 — 3 giá trị cốt lõi:**

| # | Giá trị | Mô tả |
|---|---|---|
| 01 | Lịch trình bằng hình | Phụ huynh sắp các hoạt động trong ngày bằng icon; trẻ xem việc tiếp theo và tick khi xong |
| 02 | AI chia nhỏ việc | Phụ huynh nhập một việc, AI đề xuất 4–7 bước có icon; phụ huynh sửa, duyệt |
| 03 | Chế độ trẻ an toàn | Giao diện riêng cho trẻ, dịu giác quan, có khoá để không vào nhầm phần phụ huynh |

**Hướng mở rộng (giai đoạn 2–3):** Câu chuyện xã hội do AI soạn · Nhật ký quan sát và AI tóm tắt tuần · Dùng offline · Trẻ tự chọn cảm xúc/cảm giác · Góc thư giãn · Mini-game cảm xúc · Xuất PDF gửi giáo viên/chuyên viên. Lộ trình chi tiết ở `05-ke-hoach-kiem-thu.md` mục 2.

## 3. Cơ sở khoa học

Báo cáo NCAEP 2020 (National Clearinghouse on Autism Evidence and Practice) liệt kê 28 thực hành dựa trên bằng chứng (EBP) cho trẻ tự kỷ. Ứng dụng chọn các tính năng bám theo những EBP này và điều chỉnh thiết kế theo các phát hiện nghiên cứu.

| Tính năng | Thực hành liên quan | Mức bằng chứng | Hệ quả cho thiết kế |
|---|---|---|---|
| Lịch trình bằng hình | Visual Supports (EBP) | Mạnh. Tổng quan Knight và cộng sự (2015) xác nhận là EBP, hiệu quả nhất khi đi kèm hướng dẫn có hệ thống (gợi ý, khen thưởng) | Có tick hoàn thành, gấu khen, phụ huynh chỉnh mức gợi ý |
| AI chia nhỏ việc | Task Analysis (EBP) | Mạnh | Mỗi bước một hành động, một màn hình, có icon |
| Câu chuyện xã hội | Social Narratives (EBP) | Trung bình. Các phân tích tổng hợp cho thấy hiệu quả trung bình nhỏ và không đồng đều giữa các trẻ; hiệu quả hơn khi đọc ngay trước tình huống, nhắm một hành vi, và có kiểm tra trẻ hiểu truyện | Mỗi truyện một hành vi; có 2–3 câu hỏi kiểm tra hiểu; có nhắc giờ đọc trước tình huống |
| AI soạn câu chuyện | — | Nghiên cứu SS-GEN (AAAI 2025) cho thấy LLM khó tự tuân thủ các ràng buộc của câu chuyện xã hội và cần con người lọc; nghiên cứu AutiHero (2025, 16 cặp phụ huynh–trẻ, 2 tuần) cho thấy phụ huynh chủ động tạo, chỉnh và đọc truyện cùng con, tự tin hơn khi hướng dẫn con | Ràng buộc chặt trong prompt + kiểm tra tự động + **phụ huynh duyệt bắt buộc** |
| Phụ huynh là người dùng chính | Parent-Implemented Intervention, Technology-Aided Instruction (EBP) | Mạnh | Mọi nội dung đi qua phụ huynh |
| Trẻ tự chọn cảm xúc | — | Hạn chế. Alexithymia (khó nhận ra, gọi tên cảm xúc của mình) gặp ở khoảng một nửa người tự kỷ; ở trẻ, tự đánh giá và phụ huynh đánh giá không tương quan | Thêm lựa chọn cảm giác cơ thể/giác quan; chỉ là dữ liệu tham khảo, AI không suy diễn từ đây |
| Nhật ký + tóm tắt tuần | — | Dựa trên quan sát của người lớn, đáng tin hơn tự báo của trẻ | AI chỉ mô tả lại, không diễn giải nguyên nhân |
| Góc thư giãn | Mindfulness | Có triển vọng nhưng chất lượng nghiên cứu nhìn chung yếu; dạng có vận động có thể hợp hơn vì ít phụ thuộc nhận thức | Thở theo gấu, chạm bong bóng; không tuyên bố hiệu quả |
| Mini-game cảm xúc | Emotion recognition training | Có thể cải thiện trong bài tập, chưa rõ có chuyển ra đời sống không | Tính năng phụ, không tuyên bố hiệu quả |

**Đối tượng phù hợp với bằng chứng:** phần lớn nghiên cứu được thực hiện với trẻ hiểu được tranh và câu ngắn. Với trẻ chậm phát triển nhận thức hoặc ngôn ngữ nặng, bằng chứng về câu chuyện xã hội yếu hơn; ứng dụng vẫn dùng được phần lịch trình bằng hình.

**Nguồn tham khảo:**
- NCAEP (2020). *Evidence-Based Practices for Children, Youth, and Young Adults with Autism.* https://ncaep.fpg.unc.edu/
- Knight, V., Sartini, E., & Spriggs, A. D. (2015). Evaluating visual activity schedules as evidence-based practice for individuals with ASD. *J Autism Dev Disord, 45*(1), 157–178.
- Kokina, A., & Kern, L. (2010). Social Story™ interventions for students with ASD: A meta-analysis. *J Autism Dev Disord, 40*(7), 812–826.
- Reynhout, G., & Carter, M. Evaluation of the efficacy of Social Stories™ using three single subject metrics. https://researchers.mq.edu.au/en/publications/evaluation-of-the-efficacy-of-social-stories-using-three-single-s/
- Feng, Y. et al. (2025). SS-GEN: A Social Story Generation Framework with Large Language Models. *AAAI 39*(2), 1300–1308. https://doi.org/10.1609/aaai.v39i2.32119
- AutiHero (2025). arXiv:2509.17608. https://arxiv.org/abs/2509.17608
- Berggren, S. et al. (2018). Emotion recognition training in ASD: A systematic review of challenges related to generalizability. *Dev Neurorehabil, 21*(3), 141–154.
- Griffin, C. et al. (2016). Alexithymia in children with and without ASD. *Autism Research, 9*(7), 773–780.
- Butera, C. D. et al. (2022). Relationships between alexithymia, interoception, and emotional empathy in ASD. *Autism.* https://pmc.ncbi.nlm.nih.gov/articles/PMC9839896
- Loftus, T. et al. (2023). The efficacy of mindfulness-based therapy for … children and young people with ASD: A systematic review. *Front Psychiatry, 14.* https://doi.org/10.3389/fpsyt.2023.1079471
- ASAT. Review of the Zones of Regulation Program. https://asatonline.org/research-treatment/research-synopses/review-of-the-zones-of-regulation-program/
- Báo SGGP: "TPHCM: Thêm 1 trung tâm hỗ trợ trẻ có nhu cầu đặc biệt…", "Tiếp sức trẻ tự kỷ".

## 4. Khảo sát sản phẩm liên quan (sơ bộ)

| Nhóm | Ví dụ | Điểm mạnh | Hạn chế so với nhu cầu của đề tài |
|---|---|---|---|
| A — Lịch trình bằng hình | Choiceworks, Goally, các app "visual schedule" trên Google Play | Lịch trình bằng hình, đánh dấu hoàn thành, thiết kế cho trẻ có nhu cầu đặc biệt | Chủ yếu tiếng Anh; phụ huynh phải tự soạn từng bước; thường không có câu chuyện xã hội |
| B — Câu chuyện xã hội | App tạo social story, công cụ AI tạo truyện cho trẻ | Có mẫu truyện; một số công cụ AI tạo truyện nhanh | Truyện AI phổ thông không theo quy tắc câu chuyện xã hội; ít khi có bước người lớn duyệt; ít hỗ trợ tiếng Việt |
| C — Giao tiếp bổ trợ (AAC) | Các app AAC dùng bộ ký hiệu hình | Bộ ký hiệu chuẩn, thiết kế giác quan tốt | Mục tiêu là giao tiếp, không phải chuẩn bị tình huống hay chia nhỏ việc |

**Khoảng trống:** lịch trình + chia nhỏ việc + câu chuyện xã hội trong một app, **tiếng Việt**, có AI soạn nháp nhưng phụ huynh luôn duyệt. *(Khảo sát sơ bộ theo mô tả công khai; nhóm không đánh giá chi tiết giá và tính năng từng app.)*

**SWOT rút gọn:**

| | |
|---|---|
| **S** — Điểm mạnh | Bám theo EBP; AI tiếng Việt giảm công chuẩn bị cho phụ huynh |
| **W** — Điểm yếu | Nhóm không có chuyên môn tâm lý/giáo dục đặc biệt; chưa thử với người dùng thật |
| **O** — Cơ hội | Thiếu chuyên gia và tài liệu tiếng Việt; phụ huynh có nhu cầu tự hỗ trợ con tại nhà |
| **T** — Thách thức | Nội dung AI không phù hợp với trẻ; kỳ vọng sai rằng app thay được can thiệp |

## 5. Người dùng mục tiêu

| Persona | Mô tả | Nhu cầu chính | Tính năng đáp ứng |
|---|---|---|---|
| **Phụ huynh** — chị Lan, 33 tuổi, nhân viên văn phòng | Con trai 6 tuổi được chẩn đoán tự kỷ, đang học can thiệp 2 buổi/tuần. Buổi sáng và giờ đi ngủ thường căng thẳng; sắp đưa con đi khám răng lần đầu | Chuẩn bị nhanh cho con trước việc mới; con tự làm được việc vặt; có ghi chép để trao đổi với cô giáo | Lịch trình, AI chia nhỏ việc, câu chuyện xã hội, nhật ký, xuất PDF |
| **Trẻ** — bé Bin, 6 tuổi | Hiểu tranh và câu ngắn, nói được câu 3–5 từ; nhạy cảm với tiếng ồn; thích gấu bông | Biết trước việc gì sắp xảy ra; làm từng bước một; nơi yên tĩnh khi khó chịu | Chế độ trẻ, lịch trình, trình đọc truyện, góc thư giãn |
| **Người hỗ trợ** *(ngoài hệ thống)* — cô giáo can thiệp | Không dùng app; nhận file phụ huynh gửi | Xem lịch trình, truyện, nhật ký của trẻ | Xuất PDF |

**Phạm vi đối tượng:** trẻ khoảng 4–10 tuổi, hiểu được tranh và câu ngắn, dùng app cùng phụ huynh.

## 6. Điểm khác biệt (USP)

- **Bám theo thực hành có bằng chứng:** mỗi tính năng chính tương ứng một EBP trong báo cáo NCAEP 2020; thiết kế điều chỉnh theo phát hiện nghiên cứu (mục 3).
- **AI soạn nháp, phụ huynh quyết định:** AI rút ngắn công chuẩn bị nhưng không nội dung nào tới trẻ nếu chưa được duyệt.
- **Dịu giác quan theo mặc định:** không tự phát âm thanh/video, không nhấp nháy, phụ huynh chỉnh mức kích thích.
- **Tiếng Việt và dùng offline:** lịch trình, việc và truyện đã duyệt dùng được khi không có mạng.

## 7. Phạm vi

### 7.1. Trong phạm vi (theo giai đoạn)

| Nhóm | Tính năng | Giai đoạn |
|---|---|---|
| Tài khoản | Đăng ký/đăng nhập phụ huynh, hồ sơ bé (tối đa 3 bé/tài khoản) | GĐ1 |
| Lịch trình | Tạo lịch trình ngày từ thư viện icon; trẻ xem việc hiện tại/tiếp theo, tick hoàn thành, gấu khen | GĐ1 |
| Việc nhiều bước | AI chia nhỏ việc (nháp → duyệt); trẻ làm từng bước; mức gợi ý | GĐ1 |
| Chế độ trẻ | Giao diện riêng, khoá thoát (giữ nút / phép tính), cài đặt giác quan | GĐ1 |
| Câu chuyện xã hội | AI soạn truyện + câu hỏi kiểm tra hiểu; duyệt; nhắc giờ đọc; trẻ nghe/đọc qua TTS | GĐ2 |
| Nhật ký | Phụ huynh ghi quan sát; AI tóm tắt tuần | GĐ2 |
| Offline | Lịch trình, việc, truyện đã duyệt dùng không cần mạng; nhật ký ghi offline rồi đồng bộ | GĐ2 |
| Cảm xúc & thư giãn | Trẻ tự chọn cảm xúc/cảm giác; góc thư giãn (thở theo gấu, bong bóng) | GĐ3 |
| Mở rộng | Mini-game cảm xúc (cắt đầu tiên nếu trễ); xuất PDF | GĐ3 |

### 7.2. Ngoài phạm vi

| Hạng mục | Lý do |
|---|---|
| Camera nhận diện biểu cảm, phân tích âm thanh | Độ chính xác thấp với trẻ tự kỷ; rủi ro quyền riêng tư dữ liệu trẻ em |
| Phát hiện meltdown, cảnh báo thời gian thực | Không có dữ liệu chuẩn để kiểm chứng; báo sai gây hại |
| Chatbot trò chuyện trực tiếp với trẻ | Không kiểm soát được nội dung trước khi tới trẻ |
| Chẩn đoán, sàng lọc, đánh giá mức độ tự kỷ | Ngoài chuyên môn; app không phải thiết bị y tế |
| Ảnh thật của trẻ trong truyện/lịch | Giảm dữ liệu nhạy cảm; dùng icon và biệt danh |
| Tài khoản giáo viên, chia sẻ trực tiếp | Giáo viên nhận file PDF |
| Phát hành Google Play, iOS | Phân phối APK để demo |

## 8. Các quyết định đã chốt

| # | Quyết định | Ngày |
|---|---|---|
| D1 | Tên ứng dụng: **Emotion Buddy** | 10/11/2026 |
| D2 | Định vị: công cụ hỗ trợ phụ huynh thực hiện EBP **cùng chuyên gia**, không thay thế can thiệp, không chẩn đoán | 10/11/2026 |
| D3 | Không dùng camera, micro, cảm biến; không giám sát trẻ | 10/11/2026 |
| D4 | AI chỉ là LLM gọi qua Edge Function: `breakdown-task`, `generate-story`, `summarize-week` | 10/11/2026 |
| D5 | Nội dung AI luôn ở trạng thái nháp; **chỉ hiện cho trẻ sau khi phụ huynh duyệt**; có nhãn "AI soạn" | 10/11/2026 |
| D6 | Không gửi tên thật của trẻ cho LLM; dùng biệt danh do phụ huynh đặt | 10/11/2026 |
| D7 | Stack giữ như Newspulse: Expo (React Native, TypeScript) + Supabase; phân phối APK qua EAS | 10/11/2026 |
| D8 | Icon dùng bộ đóng gói sẵn trong app; LLM chỉ được chọn icon trong danh sách khoá có sẵn | 10/11/2026 |
| D9 | Lộ trình MVP 3 giai đoạn: Lịch trình & việc → Câu chuyện & nhật ký → Cảm xúc, thư giãn & mở rộng | 10/11/2026 |
| D10 | LLM dùng gói miễn phí: **Groq** (chính) và **Gemini API Flash/Flash-Lite** (so sánh, dự phòng) qua adapter `llm.ts`; chốt mô hình sau vòng đánh giá tuần 2 | 11/11/2026 |

## 9. Thuật ngữ

| Thuật ngữ | Nghĩa trong dự án |
|---|---|
| EBP | Thực hành dựa trên bằng chứng (evidence-based practice) |
| Lịch trình bằng hình | Chuỗi hoạt động trong ngày, mỗi hoạt động một icon và nhãn ngắn |
| Việc nhiều bước | Một hoạt động được chia thành 4–7 bước (task analysis) |
| Mức gợi ý | Lượng hỗ trợ hiển thị khi trẻ làm một bước: đầy đủ (icon + chữ + đọc to) / vừa (icon + chữ) / ít (chỉ icon) |
| Câu chuyện xã hội | Truyện ngắn mô tả một tình huống và hành vi mong muốn, kể ở ngôi thứ nhất của trẻ |
| Câu hỏi kiểm tra hiểu | 2–3 câu hỏi chọn hình ở cuối truyện |
| Nháp / Đã duyệt | Trạng thái nội dung AI: nháp chỉ phụ huynh thấy; đã duyệt thì trẻ thấy |
| Chế độ trẻ | Giao diện dành cho trẻ, khoá các chức năng của phụ huynh |
| Quan sát | Một mục nhật ký phụ huynh ghi: thời điểm, bối cảnh, chuyện xảy ra, điều diễn ra trước đó |
| Check-in | Lựa chọn cảm xúc/cảm giác do trẻ tự bấm |
| Alexithymia | Khó nhận ra và gọi tên cảm xúc của chính mình |
| Edge Function | Hàm serverless của Supabase, nơi duy nhất được gọi LLM |
