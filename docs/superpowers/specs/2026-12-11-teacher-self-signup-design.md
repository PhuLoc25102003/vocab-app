# Giáo viên tự bật tài khoản giáo viên (bước A)

## Mục đích

Đợt giới thiệu trên nhóm Facebook ưu tiên lấy người dùng. Hiện ai đăng ký cũng là `STUDENT`; muốn tạo lớp phải chờ ADMIN đổi vai trò bằng tay, trong lúc chờ chỉ thấy "Tài khoản giáo viên mới xem được trang quản lý lớp". Giáo viên từ Facebook sẽ bỏ đi ở bước này.

## Mục tiêu

- Giáo viên tự bật quyền giáo viên trong vài giây, không cần ai duyệt.
- Lần đầu vào, giáo viên biết ba việc cần làm: tạo lớp, giao một bộ từ, gửi mã lớp.

## Không làm

- Duyệt giáo viên, xác minh trường lớp.
- Thu phí, giới hạn gói (để sau khi có số liệu).
- Cầu nối từ link chia sẻ sang lớp (bước B, PR riêng).

## Phải tránh

- Bắt người dùng chọn vai trò ngay lúc đăng ký: đăng nhập Google bỏ qua form đăng ký, và học sinh dễ chọn nhầm.
- Học sinh tự bật nhầm rồi mất giao diện học sinh: giáo viên vẫn học được như học sinh, nên chỉ cần lời giải thích rõ.

## Cách đã cân nhắc

1. **Ô "Tôi là giáo viên" trong form đăng ký**: gọn nhưng không có với đăng nhập Google, và không có cho người đã đăng ký.
2. **Nút bật ở chỗ người dùng cần (chọn)**: trang Lớp học của học sinh, Cài đặt tài khoản, và link "Dành cho giáo viên" từ trang giới thiệu. Dùng được với cả Google và tài khoản cũ.
3. **Gửi yêu cầu, ADMIN duyệt**: an toàn hơn nhưng vẫn là chỗ chặn cần gỡ.

Đã chọn cách 2 (người dùng chọn hướng A, rồi tới B).

## Thiết kế

- API `POST /users/me/teacher`: `STUDENT` thành `TEACHER`, trả người dùng mới. Đã là `TEACHER` hoặc `ADMIN` thì giữ nguyên, trả 200. Không có đường tự hạ quyền; ADMIN vẫn đổi được ở trang quản trị.
- Web:
  - Trang Lớp học của học sinh: thay dòng "chỉ dành cho giáo viên" bằng khung "Bạn là giáo viên?" kèm nút "Bật tài khoản giáo viên" và hộp xác nhận một câu (giáo viên vẫn học được như cũ).
  - Cài đặt tài khoản: cùng nút đó.
  - Trang giới thiệu: link "Dành cho giáo viên" tới `/classes?teacher=1`; chưa đăng nhập thì qua `/login?next=...` như hiện có, vào tới nơi thì mở sẵn hộp xác nhận.
  - Tổng quan giáo viên khi chưa có lớp: danh sách ba bước (tạo lớp, giao bộ từ, gửi mã lớp), bước đã xong có dấu tích.
- Mobile trước, vùng bấm 44 px, đủ trạng thái loading, lỗi.

## Để người làm tự quyết

- Câu chữ cụ thể, icon, vị trí nút trong Cài đặt.
- Danh sách ba bước đọc trạng thái từ dữ liệu lớp có sẵn hay thêm trường.
