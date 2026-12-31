# Use case: học tập và ôn tập

## UC-L1. Lõi học dùng chung

- **Việc:** 1.13. **Người dùng:** web và API. **Trạng thái:** Đủ.
- **Phải có:** kiểu `Question`, `GradeResult`; registry chế độ học; chấm điểm và SRS trong `@vocab/shared`, không phụ thuộc React hay NestJS.
- **Quy tắc chấm:** không phân biệt hoa thường, bỏ khoảng trắng thừa, giữ nguyên dấu tiếng Việt và chuẩn hoá về NFC.
- **Quy tắc SRS:** đúng lần đầu ôn sau 1 ngày, lần hai sau 6 ngày, sau đó nhân hệ số dễ, tối đa 365 ngày. Sai thì ôn lại sau 10 phút.
- **Ngoại lệ:** chế độ chưa đăng ký báo lỗi; trả lời trước hạn không làm khoảng ôn tăng.
- **Test đã có:** unit cho `grading`, `srs`, `stats`, `registry` và từng chế độ.

## UC-L2. Chạy một phiên học

- **Việc:** 1.14, 1.15, 1.39. **Người dùng:** người đã đăng nhập. **Trạng thái:** Đủ.
- **Phải có:**
  - Bắt đầu phiên, thanh tiến độ, nút thoát.
  - Server tự chấm lại, không tin kết quả từ client.
  - Gửi đáp án theo lô, tối đa 200 mỗi lô, không chặn việc học khi lỗi mạng.
  - Giữ tiến độ khi tải lại, đóng tab hoặc mất mạng.
- **Luồng chính:** chọn chế độ, nhận câu hỏi, trả lời từng câu, đáp án được gửi nền, câu cuối xong thì kết thúc phiên và hiện kết quả.
- **Ngoại lệ:**
  - Bộ không có thẻ, không có quyền, không còn thẻ đến hạn: trạng thái riêng có nút quay lại.
  - Gửi lại cùng đáp án: không tính hai lần.
  - Phiên đã kết thúc: từ chối đáp án mới.
  - Token hết hạn giữa phiên: tự refresh và học tiếp.
  - Bộ bị xoá hoặc sửa giữa phiên: câu không còn hợp lệ bị bỏ qua, không làm hỏng phiên.
- **Test đã có:** `study-sessions.integration`, `study-shell.test`, `session.store.test`.
- **Cách giữ tiến độ:** phiên và hàng đợi đáp án nằm trong `sessionStorage` của tab tối đa 12 giờ, xoá khi đăng xuất. Đáp án gửi bằng `keepalive`, server bỏ qua đáp án gửi lại y hệt.
- **Thứ tự câu hỏi và trộn thẻ ngẫu nhiên (6.18):** Mặc định toàn bộ 9 chế độ học đều trộn thẻ ngẫu nhiên (`shuffle: true`). Nút chuyển đổi `ShuffleToggle` ở thanh tiêu đề `StudyFrame` (cả mobile và desktop) cho phép người học tắt chế độ ngẫu nhiên để chuyển về thứ tự danh sách từ gốc (phù hợp học sinh yếu). Lựa chọn được lưu trong `localStorage` (`vocab.study.shuffle`).
- **Tốc độ đọc và phát âm trực tiếp trên chế độ học (6.20):** Bỏ ô chọn tốc độ trong Cài đặt tài khoản. Nút `SpeechRateToggle` trên thanh tiêu đề `StudyFrame` cho phép chuyển đổi tốc độ đọc giữa Bình thường (1.0x) và Chậm (0.8x) trực tiếp trong phiên học mà không cần vào Setup. Mọi nút `AudioButton` trong các chế độ học (Flashcard, Trắc nghiệm, Tự luận, Luyện nói, Kiểm tra, Nghe viết) hỗ trợ nút ốc sên để nghe chậm ngay tại chỗ.
- **Test cần thêm:** E2E đóng trang rồi xem thống kê; E2E mất mạng rồi có mạng lại.

## UC-L3. Xem kết quả phiên

- **Việc:** 1.15, 1.45. **Người dùng:** người học. **Trạng thái:** Đủ.
- **Phải có:** số câu đúng trên tổng, danh sách từ cần ôn, nút học lại toàn bộ, nút học lại thẻ sai, nút về bộ từ.
- **Luồng chính:** học xong, xem kết quả, học lại thẻ sai hoặc quay về.
- **Ngoại lệ:** gửi kết quả lỗi thì có nút thử lại và không mất đáp án; đúng hết thì ẩn nút học lại thẻ sai.
- **Quy tắc điểm:** tính theo lần trả lời đầu tiên của mỗi thẻ.
- **Test đã có:** `study-sessions.integration`, `study-shell.test`, E2E chế độ Viết, kể cả học lại thẻ sai ở component và thẻ phải thuộc bộ từ ở API.

## UC-L4. Chế độ Flashcard

- **Việc:** 1.16. **Người dùng:** người học. **Trạng thái:** Đủ.
- **Phải có:** mặt trước và mặt sau, lật bằng bấm hoặc Space, "Chưa nhớ" phím 1, "Đã nhớ" phím 2, phát âm từng mặt.
- **Luồng chính:** xem từ, lật thẻ, tự đánh giá, sang thẻ tiếp.
- **Ngoại lệ:** không chấm khi chưa lật; phím tắt không chạy khi đang focus nút khác; `prefers-reduced-motion` tắt hiệu ứng lật; từ rất dài không tràn ở 360 px.
- **Test đã có:** `flashcard-mode.test`, unit chế độ, E2E khách học thử.
- **Test cần thêm:** E2E tài khoản học bằng bàn phím và tiến độ được lưu.

## UC-L5. Khách học thử

- **Việc:** 1.16. **Người dùng:** khách. **Trạng thái:** Đủ.
- **Phải có:** học 4 chế độ trên bộ công khai, chấm trên trình duyệt, không gửi dữ liệu học lên API, lời mời đăng nhập ở kết quả.
- **Luồng chính:** mở trang công khai, học thử, xem kết quả, đăng nhập và quay lại đúng chế độ.
- **Ngoại lệ:** bộ không còn công khai hiện "Không tìm thấy"; tải lại thì bắt đầu lại, điều này chấp nhận được với khách.
- **Test đã có:** `guest-backend.test`, E2E khách học thử không gửi request ghi.

## UC-L6. Phát âm

- **Việc:** 1.17. **Người dùng:** mọi người. **Trạng thái:** Đủ, chưa nghe thử bằng tai.
- **Phải có:** nút nghe ở thẻ và câu hỏi, đọc đúng ngôn ngữ của từ hoặc nghĩa, ẩn nút khi trình duyệt không hỗ trợ.
- **Ngoại lệ:** máy không có giọng đọc của ngôn ngữ đó; bấm liên tục thì huỷ câu đang đọc; rời trang thì dừng đọc.
- **Test đã có:** `audio-button.test`.
- **Test thủ công:** Chrome, Edge, Safari iOS, Chrome Android với tiếng Anh và tiếng Việt.

## UC-L7. Chế độ Viết

- **Việc:** 1.24. **Người dùng:** người học. **Trạng thái:** Đủ.
- **Phải có:** hiện nghĩa, ô nhập từ, Enter để kiểm tra, báo đúng sai bằng chữ và icon, gạch đỏ phần sai, hiện đáp án đúng.
- **Ngoại lệ:** ô trống không gửi được; đáp án khác hoa thường vẫn đúng; thiếu dấu là sai; từ nhiều chữ và ký tự đặc biệt.
- **Test đã có:** `typed-answer.test`, unit `write`, E2E.

## UC-L8. Chế độ Nghe viết

- **Việc:** 1.25. **Người dùng:** người học. **Trạng thái:** Đủ.
- **Phải có:** tự đọc từ khi vào câu, nút nghe lại, ô nhập, chấm như chế độ Viết, không lộ đáp án trên màn hình trước khi chấm.
- **Ngoại lệ:** trình duyệt không hỗ trợ phát âm thì báo rõ và mời chọn chế độ khác; trình duyệt chặn tự phát thì vẫn có nút nghe.
- **Test đã có:** `dictation-mode.test`, unit `dictation`.
- **Test cần thêm:** E2E với `speechSynthesis` giả. Thủ công trên điện thoại.

## UC-L9. Chế độ Trắc nghiệm

- **Việc:** 1.26. **Người dùng:** người học. **Trạng thái:** Đủ.
- **Phải có:** 4 lựa chọn lấy từ các thẻ khác, không trùng nhau, chọn bằng bấm hoặc phím số, báo đúng sai rồi sang câu.
- **Ngoại lệ:** bộ quá ít thẻ thì có ít lựa chọn hơn; các thẻ trùng nghĩa không tạo hai đáp án giống nhau; không đổi đáp án sau khi đã chấm.
- **Test đã có:** `mcq-mode.test`, unit `mcq`.
- **Test cần thêm:** E2E bộ 1 thẻ và bộ nhiều thẻ.

## UC-L10. Ôn hôm nay

- **Việc:** 1.13, 1.27, 1.45, 5.28, 5.36, 6.17. **Người dùng:** người đã đăng nhập. **Trạng thái:** Đủ.
- **Phải có:** tổng số thẻ đến hạn, danh sách bộ có thẻ đến hạn, phân trang, chọn chế độ ôn, phiên chỉ gồm thẻ đến hạn.
- **Luồng chính:** mở trang, chọn bộ và chế độ, ôn xong thì số thẻ giảm.
- **Nhiều chế độ (5.28, 5.36, 6.17):** ô "Ôn bằng chế độ" cho chọn một, nhiều hoặc tất cả chế độ theo thứ tự (mặc định chỉ Flashcard, hỗ trợ đủ 9 chế độ gồm cả Kiểm tra `TEST` và Luyện nói `SPEAK`). Thẻ bộ từ liên kết trực tiếp vào phiên ôn bài (`reviewHref`). Thanh điều hướng `AppNav` giữ active mục "Ôn tập" trong suốt phiên ôn (`fromReview`). Chọn nhiều thì các phiên chạy nối tiếp như lộ trình:
  - Thanh bước ở đầu (`ReviewSteps` / `header`) hiển thị các chế độ đã chọn, đánh dấu chế độ đã học (check xanh), chế độ đang học (nổi bật) và chế độ kế tiếp.
  - Sau phiên đầu tiên, danh sách thẻ của phiên đầu được lưu trong `sessionStorage` (`vocab.review-cards:<setId>`) và chuỗi chế độ (`vocab.review-chain:<setId>`) để các chế độ tiếp theo ôn đúng tập thẻ này mà không bị lỗi hết thẻ do thẻ đã được dời lịch.
  - Khi hoàn thành từng chế độ, màn kết quả có nút chuyển sang chế độ tiếp theo (`chainHref`), tự động cập nhật danh sách chế độ còn lại trong query param `next`.
  - Màn kết quả của chế độ cuối cùng trong chuỗi báo đã hoàn thành mọi chế độ, có nút "Về Ôn hôm nay" và xoá tập thẻ, chuỗi chế độ đã lưu.
  - Chế độ không dùng được với bộ thì tự bỏ qua và báo một dòng thông báo (toast).
  - Lựa chọn chế độ lưu trên thiết bị. Kiểu khối tóm tắt, chip chế độ và thanh bước ở mục "Khối Ôn hôm nay" trong `docs/05-ui-tokens.md`.
- **Ngoại lệ:** không có thẻ đến hạn thì mời học thêm; ôn xong hết thì báo đã xong; bộ đã xoá không xuất hiện; thẻ sai sẽ quay lại sau 10 phút.
- **Test đã có:** `review-due.integration`, `due-sets.test`, `review-chain.test`.
- **Test cần thêm:** E2E đặt thẻ đến hạn trong database test, ôn xong danh sách cập nhật.

## UC-L14. Từ hay sai

- **Việc:** 7.33. **Người dùng:** người đã đăng nhập. **Trạng thái:** Đủ.
- **Phải có:** mục "Từ hay sai" ở trang Ôn hôm nay gom từ hay sai ở mọi bộ (`isHardWord`: lần gần nhất sai, hoặc sai từ 2 lần mà chưa thuộc), mỗi bộ một thẻ có số từ hay sai và 3 từ xem trước, bộ nhiều từ hay sai trước. Ôn bằng đúng các chế độ đã chọn ở ô "Ôn bằng chế độ" của trang, dùng chung với thẻ đến hạn (`useReviewModes`), chọn nhiều thì ôn nối tiếp trên cùng các từ hay sai; hôm nay không có thẻ đến hạn thì ô chọn chế độ hiện ngay trong mục; nút ngắn "Ôn lại" như "Ôn ngay" để không đè tên bộ (việc 7.37).
- **Luồng chính:** bấm thẻ hoặc nút "Ôn lại", web lưu tối đa 30 thẻ sai nhiều nhất vào `sessionStorage` (`vocab.review-cards:<setId>`) rồi mở phiên `review=1` như chuỗi ôn; trả lời đúng và ôn đủ thì từ rời danh sách, học xong phiên thì danh sách tải lại.
- **Ngoại lệ:** chưa có từ hay sai thì báo một dòng nhẹ, không có nút ôn; tải lỗi thì có nút thử lại; mục luôn hiện kể cả khi không có thẻ đến hạn.
- **Test đã có:** `review-hard.integration`, `hard-words.test`.

## UC-L11. Thống kê

- **Việc:** 1.28, 1.44. **Người dùng:** người đã đăng nhập. **Trạng thái:** Đủ.
- **Phải có:** chuỗi ngày học, số từ đã thuộc, số câu hôm nay, từ hay sai, số thẻ đến hạn kèm nút "Ôn ngay".
- **Quy tắc:** ngày tính theo giờ Việt Nam. Từ đã thuộc có khoảng ôn từ 6 ngày. Chưa học hôm nay vẫn giữ chuỗi nếu hôm qua có học.
- **Ngoại lệ:** chưa học gì thì mời bắt đầu; lỗi mạng có nút thử lại; bộ đã xoá không nằm trong từ hay sai.
- **Test đã có:** `stats.integration`, `stats-overview.test`, unit `stats`, E2E.
- **Test cần thêm:** integration ranh giới 0 giờ Việt Nam.

## UC-L12. Âm thanh khi trả lời đúng

- **Việc:** 5.24. **Người dùng:** mọi người, kể cả khách học thử. **Trạng thái:** Đủ, chưa nghe thử bằng tai trên điện thoại.
- **Phải có:** một tiếng chuông ngắn (hai nốt đi lên, dưới 0,3 giây, âm lượng nhỏ) ngay khi đáp án được chấm đúng ở Flashcard (bấm "Đã nhớ"), Học kỹ, Viết, Nghe viết, Điền từ, Trắc nghiệm, Ghép cặp (mỗi cặp đúng) và Luyện nói. Trả lời sai không phát âm thanh để không làm nản. Bật tắt ở Tài khoản, mục "Giọng đọc và âm thanh", lưu trên thiết bị, mặc định bật; bật lên thì phát thử một lần.
- **Quy tắc:** Kiểm tra không phát âm thanh trong lúc làm vì sẽ lộ đáp án. Âm thanh tạo bằng Web Audio, không tải file. Âm thanh chỉ là phản hồi phụ, màu, icon và chữ "Chính xác" vẫn giữ nguyên.
- **Ngoại lệ:** trình duyệt không có Web Audio thì ẩn nút bật tắt và không phát; localStorage bị chặn thì coi như bật; lỗi phát âm thanh không làm hỏng phiên học.
- **Test đã có:** `sound.test`, `mcq-mode.test`.
- **Test thủ công:** Chrome Android, Safari iOS (chế độ im lặng), Chrome máy tính.

## UC-L13. Chế độ Luyện nói và Nhận diện giọng nói

- **Việc:** 4.1, 6.18. **Người dùng:** người học. **Trạng thái:** Đủ.
- **Phải có:** hiện từ/nghĩa/phiên âm, nút micro thu âm, phân tích phát âm qua Web Speech Recognition API, chấm điểm bằng `gradeSpokenText`.
- **Tối ưu nhận diện giọng nói (6.18):**
  - Sử dụng tag vùng ngôn ngữ chuẩn (`en-US` / `en-GB` theo cài đặt người học) thay vì mã chung `en`, giúp kích hoạt mô hình âm học tiếng Anh chính xác trên Chrome Android.
  - Tăng `MAX_ALTERNATIVES = 10` để kiểm tra tối đa các phương án nhận diện từ Google Speech Engine.
  - Bóc tách dấu câu (`. , ! ?`) và xử lý mạo từ ("an apple", "the cat" cho "apple", "cat").
  - Trích xuất phương án thay thế trong ngoặc đơn hoặc gạch chéo ("autumn (fall)", "cinema / movie theater").
  - Chấm theo câu máy nhận dạng tin nhất (ngoại lệ ở mục nới bên dưới). Chỉ bỏ qua khác biệt về cách viết: từ đồng âm, từ ghép viết liền hay tách (`e-mail`/`email`), chính tả Anh-Anh và Anh-Mỹ (`theatre`/`theater`, `colour`/`color`), và từ từ 8 chữ bị ghi lệch một chữ ở giữa. Sai hoặc mất âm cuối (`mouth` thành `mout`, `cat` thành `cap`) và số ít, số nhiều (`apple`, `apples`) đều tính sai.
  - Nới (`judgeSpokenTranscripts`): từ cần đọc nằm trong 5 phương án đầu thì tính đúng, trừ khi câu đầu mất, thừa hoặc sai rõ một âm. Cặp âm chỉ khác độ rung (b/p, d/t, g/k, f/v, s/z) máy hay ghi lẫn nên không coi là lỗi rõ; chỉ lệch cặp này thì cho nói lại, chưa chấm.
  - Chống gian lận: micro mở thì mọi nút loa khoá và tiếng đang phát dừng (`blockSpeaker` trong `lib/speech.ts`). Phát từ một thiết bị khác thì trình duyệt không phát hiện được.
  - "Đang nghe" chỉ hiện khi micro thật sự thu tiếng (`audiostart`), để không mất âm đầu của từ ngắn như `pea`, `bee`.
  - Mọi hướng dẫn và kết quả nằm trong một khung dưới micro, micro không bị đẩy đi; lỗi phụ nằm trong phần mở thêm.
  - Máy nghe chưa rõ thì chưa chấm, cho nói lại tối đa 2 lần trước khi tính điểm: câu sai mà từ đang học nằm ở phương án sau, chỉ có câu tạm, hoặc độ chắc dưới 0,5. Trình duyệt không cho chỉnh độ nhạy micro, nên nói quá nhỏ chỉ được nhắc đưa micro gần và đọc to hơn.
  - Sau mỗi lần nói, `analyzeSpokenText` (`@vocab/shared`) chỉ ra chỗ sai: thiếu hay thừa từ, sai âm đầu, nguyên âm giữa, âm cuối, thiếu âm cuối, thừa đuôi số nhiều, hay nói thành từ khác hẳn. Màn hình tô đoạn sai trong từ (mou**th**), ghi cần âm nào, máy nghe ra gì và mẹo đặt lưỡi, môi cho âm đó (âm cuối lấy theo phiên âm IPA của thẻ nếu có). Đọc đúng mà máy ghi cách viết khác (`two` thành `to`) thì hiện từ đang học kèm một dòng giải thích.
- **Trình duyệt không hỗ trợ (6.18):** Nút micro luôn hiển thị với cảnh báo vàng; bấm vào mở modal `UnsupportedSpeechDialog` giải thích nguyên nhân và đề xuất các trình duyệt tương thích (Google Chrome, Microsoft Edge, Samsung Internet, Safari iOS 14.5+), kèm chỉ dẫn mở trình duyệt ngoài khi dùng in-app WebView (Zalo, Facebook).
- **Test đã có:** `speak-mode.test`, `grading.test` (unit cho `gradeSpokenText`).
