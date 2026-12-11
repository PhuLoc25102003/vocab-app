# Chế độ Đặt câu có AI chấm (issue #501)

## Vì sao

Đặt câu là mức khó nhất: học sinh tự dùng được từ chứ không chỉ nhận ra hay gõ lại. Giáo viên nhìn câu là biết em hiểu từ hay chưa, nên đây là tính năng giáo viên và trung tâm sẵn lòng trả tiền. App đang dùng Gemini gói miễn phí, nên phải giữ số request thấp và vẫn cho học sinh học tiếp khi hết lượt.

## Đã chốt

- Chế độ mới `SENTENCE` ("Đặt câu"), theo `StudyModeStrategy`. Trong lộ trình nó đứng sau Luyện nói, trước Kiểm tra.
- Mỗi vòng có tối đa 5 từ. Học sinh viết đủ câu rồi bấm "Nộp để chấm" một lần. AI chấm cả lô trong **một request**, nên phần hướng dẫn chấm chỉ gửi một lần.
- **Lọc bằng code trước khi gọi AI** (`checkSentence` ở shared). Câu không qua bước lọc bị báo lỗi ngay trên web và không tốn lượt AI. Câu bị loại khi:
  - Thiếu từ cần dùng. Dạng biến đổi vẫn được chấp nhận: so theo gốc từ (bỏ `e` cuối, cắt 2–3 chữ cuối với từ dài), nên `ambitions`, `ambitious`, `studies`, `making` đều qua. Động từ bất quy tắc như `went` không qua; lỗi này chấp nhận được.
  - Câu ngắn hơn 4 từ, hoặc dài hơn 200 ký tự.
  - Câu trùng câu ví dụ của thẻ (so sau khi bỏ dấu câu và chữ hoa).
- **AI trả JSON cố định**, mỗi câu một mục `{ score, corrected, comment }`:
  - `score` 0 là sai nghĩa, 1 là đúng nghĩa nhưng sai ngữ pháp, 2 là tốt.
  - `comment` tối đa 1–2 câu tiếng Việt.
  - Không bật chế độ suy nghĩ (giống luồng điền thẻ). Nhiệt độ 0,2.
- **Tính đúng sai:** câu đúng khi `score >= 1` (em đã hiểu từ). Kết quả này đi vào SRS và XP như các chế độ tự nhớ khác (XP loại `recall`).
- **Lưu lại:** câu của học sinh lưu ở `Attempt.answer`, kết quả chấm ở cột mới `Attempt.feedback` (JSON, cho phép null). Giáo viên xem câu học sinh viết trong trang kết quả bài giao.
- **Hết lượt AI không chặn việc học:** câu qua bước lọc được tính 1 điểm và ghi "chưa chấm ngữ pháp vì hết lượt AI hôm nay" (`aiGraded: false`).
- Khách chưa đăng nhập không dùng được chế độ này (cần tài khoản để tính lượt).

## Hạn mức

Mỗi lần gọi AI chấm một lô tối đa 5 câu. Ước tính khoảng 300 token hướng dẫn cộng 5 × 60 token câu và từ vựng, tức khoảng 600 token đầu vào; đầu ra khoảng 5 × 120 = 600 token.

| Gói AI                                                          | Giá một lô 5 câu | 3.000 câu/tháng (lớp 30 em, 5 câu/ngày) |
| --------------------------------------------------------------- | ---------------- | --------------------------------------- |
| Gemini 2.5 Flash-Lite trả phí (0,10/0,40 USD mỗi 1 triệu token) | ~0,0003 USD      | ~0,18 USD                               |
| Gemini 3.1 Flash-Lite trả phí (0,25/1,5 USD)                    | ~0,001 USD       | ~0,6 USD                                |

Gói miễn phí giới hạn số request theo phút và theo ngày cho **cả dự án** (khoảng 15 request/phút và khoảng 1.000 request/ngày với Flash-Lite; Google có thể đổi). Lượt điền thẻ bằng AI cũng dùng chung giới hạn này. Vì vậy hạn mức được chốt như sau:

- **Mỗi học sinh:** 4 lượt chấm/ngày (`AI_SENTENCE_BATCHES_PER_USER`), tức tối đa 20 câu/ngày. Con số này bằng lượt điền thẻ (20/ngày) và vượt mức "10 câu/ngày" của học sinh chăm. Mỗi phút tối đa 2 lượt để tránh bấm liên tục.
- **Cả app:** 600 lượt chấm/ngày (`AI_SENTENCE_DAILY_LIMIT`), để lại khoảng 400 request cho điền thẻ. Như vậy đủ cho 150 học sinh dùng hết lượt mỗi ngày, hoặc 20 lớp 30 em mỗi em nộp một vòng 5 câu.
- Cả hai giá trị đặt bằng biến môi trường. Khi chuyển sang gói trả phí thì tăng lên, không phải sửa code. Gói trả phí còn có lợi là Google không dùng dữ liệu của học sinh, mà phần lớn học sinh chưa đủ 18 tuổi.
- Bộ đếm dùng chung kho của throttler, giống lượt điền thẻ: Upstash Redis trên production, bộ nhớ khi chạy local.

## Để sau

- Giới hạn theo gói (Free/Pro) sẽ làm cùng phần thanh toán, sau đợt thử.
- Cho giáo viên chấm lại hoặc sửa điểm AI.
