# Chuẩn bị cho đợt dùng thử: các tính năng giáo viên còn thiếu

Gộp bước A (`2026-12-11-teacher-self-signup-design.md`, đã duyệt), bước B và những tính năng sau này sẽ thu phí, làm trong một nhánh, một PR.

## Mục đích

Đợt giới thiệu trên Facebook ưu tiên lấy người dùng: miễn phí toàn bộ trong thời gian thử nghiệm. Hết đợt thử thì thu phí giáo viên dạy thêm và trung tâm, cho nhiều lớp, lịch sử dài, báo cáo và xuất file. Những tính năng sẽ thu phí phải có ngay từ lúc thử, để đo xem giáo viên có dùng không và đặt giá theo số liệu.

## Đã có, không làm lại

Nhiều lớp, giao bài, tab Tiến độ, nút nhắc, hồ sơ học sinh 7 ngày, mail báo cáo tuần cho người học (`jobs/weekly-report-mail.ts`), thư viện ghi Excel ở web (`lib/xlsx.ts`), thống kê admin (`admin-stats`), hạn mức AI (`AI_DAILY_LIMIT_PER_USER`).

## Mục tiêu

1. **Giáo viên tự bật tài khoản** (bước A, như spec đã duyệt), kèm ba bước bắt đầu có dấu tích.
2. **Cầu nối link chia sẻ sang lớp học** (bước B): chủ bộ từ thấy số người đã học, không có tên; có nút "Tạo lớp để xem từng em". Học sinh học bộ từ của một giáo viên có lớp thì thấy lời mời xin mã lớp.
3. **Lịch sử dài hơn trong hồ sơ học sinh:** chọn 7 hoặc 30 ngày.
4. **Báo cáo lớp:** xuất Excel và trang in (lưu PDF bằng lệnh in của trình duyệt) cho từng lớp, theo 7 hoặc 30 ngày.
5. **Mail báo cáo tuần cho giáo viên:** mỗi lớp có tỉ lệ nộp, số em bỏ lỡ, số em 7 ngày chưa học, kèm link tới tab Tiến độ.
6. **Số liệu sử dụng cho admin:** số giáo viên, số giáo viên có từ 2 lớp, sĩ số trung vị, số lần xuất Excel, in báo cáo, nhắc học, bật giáo viên trong 30 ngày.
7. **Thông báo thử nghiệm:** "Đang thử nghiệm: miễn phí toàn bộ. Sau đó vẫn có gói miễn phí, người dùng sớm được ưu đãi." ở trang giới thiệu và Tổng quan giáo viên.

## Không làm

Giới hạn theo gói, trang chọn gói, thanh toán, gói trung tâm nhiều giáo viên, mail gửi phụ huynh, đếm khách chưa đăng nhập. Làm sau đợt thử.

## Phải tránh

- Chặn học sinh vì gói của giáo viên.
- Lộ danh tính người học bộ từ chia sẻ cho người không phải giáo viên của họ.
- Lộ mã lớp cho người lạ.
- Mail gửi vượt hạn mức Brevo (`MAIL_DAILY_LIMIT`).

## Cách đã cân nhắc và quyết định

- **Báo cáo cho phụ huynh:** gửi thẳng cho phụ huynh thì phải thu email phụ huynh của học sinh nhỏ tuổi. Chọn báo cáo cho giáo viên (Excel, bản in) để giáo viên tự gửi.
- **PDF:** thư viện tạo PDF thì nặng và khó hiển thị tiếng Việt. Chọn trang in có CSS riêng, người dùng bấm "In" rồi "Lưu dưới dạng PDF".
- **Excel:** tạo ở web bằng `lib/xlsx.ts` sẵn có, từ dữ liệu API trả về. Không thêm thư viện.
- **Đếm người học:** chỉ đếm người có tài khoản, dựa trên `StudySession` sẵn có. Không đổi database.
- **Lời mời vào lớp:** không hiện mã lớp. Chỉ ghi "Cô/thầy {tên} có lớp trên app, xin mã lớp để vào", kèm nút tới ô nhập mã ở `/classes`.
- **Số liệu sử dụng:** thêm bảng `UsageEvent` (kiểu thêm). Sự kiện phía server ghi ở service; sự kiện chỉ có ở web (xuất Excel, in) gửi qua `POST /usage-events`.
- **Mail giáo viên:** dùng chung job hằng ngày và cách chọn tuần `weeklyReportWeek`, thêm `ReminderKind.TEACHER_WEEKLY_REPORT` để không gửi trùng, theo cùng tuỳ chọn tắt mail báo cáo tuần của người dùng. Chỉ gửi cho giáo viên có lớp có ít nhất một học sinh.

## Báo cáo là bằng chứng học tập (chốt thêm, issue #501)

Tình huống chính: học sinh không chịu học, phụ huynh trách giáo viên. Báo cáo phải cho thấy rõ là do em không học, so với cả lớp, trong khoảng thời gian cụ thể.

- **Báo cáo lớp** (`/classes/:id/report?days=7|30`): đầu trang có tên lớp, giáo viên, khoảng ngày. Bốn số tổng (tỉ lệ nộp bài, ngày học trung bình, số từ thuộc trung bình, số em cần chú ý). Khung "Cần chú ý" liệt kê em và lý do bằng câu cụ thể ("Không học 12/30 ngày gần nhất", "Bỏ lỡ 3/4 bài"). Bảng từng em: dải 30 ô ngày học (ô đậm là ngày có học), thanh bài đã nộp/phải làm, số từ thuộc, điểm trung bình, lần học cuối. Sắp xếp em cần chú ý lên đầu.
- **Báo cáo từng em** (`/classes/:id/members/:userId/report?days=`): một trang A4 để đưa phụ huynh: số ngày học so với trung vị của lớp, số câu đã làm so với trung vị, bài đã nộp/bỏ lỡ (liệt kê tên bài và hạn), từ đã thuộc, điểm từng bài, từ hay sai, kèm một câu kết luận tự sinh dựa trên số liệu ("Em học 3/30 ngày, lớp trung vị 18 ngày; bỏ lỡ 3 trong 4 bài").
- **Thống kê thông minh:** so với trung vị lớp (không dùng trung bình để tránh bị kéo bởi vài em chăm), mức "cần chú ý" khi: bỏ lỡ từ 1 bài, hoặc số ngày học dưới một nửa trung vị lớp, hoặc 7 ngày gần nhất không học. Không gắn nhãn tiêu cực với em mới vào lớp: chỉ tính trong khoảng từ ngày em vào lớp.
- **In đẹp:** khổ A4 dọc, chữ đen trên nền trắng khi in, không bóng, không nền kính, dải ngày học vẫn đọc được khi in đen trắng (ô có học là ô đặc, ô không học là ô viền).
- **Excel:** hai sheet "Tổng hợp" và "Bài tập", cùng số liệu với bản in.

## Để người làm tự quyết

Câu chữ, icon, vị trí nút, bố cục bản in, tên cột Excel.
