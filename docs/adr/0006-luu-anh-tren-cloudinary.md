# 0006. Lưu ảnh trên Cloudinary thay cho Cloudflare R2

Ngày: 2026-11-29. Trạng thái: Đã chấp nhận.

## Bối cảnh

Ảnh của thẻ và ảnh bìa bộ từ được thiết kế lưu trên Cloudflare R2, nhưng bật R2 bắt buộc thêm thẻ thanh toán nên tải ảnh từ máy chưa bao giờ chạy trên production. Lưu ảnh trong Postgres (Neon gói Free khoảng 0,5 GB) làm database nhanh đầy và mọi lượt xem ảnh phải đi qua API đang ngủ trên Render.

## Quyết định

Dùng Cloudinary gói Free, không cần thẻ thanh toán. API ký tham số tải lên (SHA-1 với API secret), trình duyệt `POST` ảnh thẳng lên Cloudinary. Ảnh lưu dạng WebP, cạnh dài tối đa 1280 px nhờ `format` và `transformation` nằm trong chữ ký. Web thu nhỏ ảnh trước khi gửi. Bỏ hẳn mã R2 và chữ ký SigV4.

## Hệ quả

- Không cần bucket hay CORS, chỉ ba biến `CLOUDINARY_*` trên Render.
- Ảnh được phục vụ qua CDN `res.cloudinary.com`, không tốn băng thông của Render, Vercel hay Neon.
- Chữ ký Cloudinary không giới hạn dung lượng tệp; giới hạn dựa vào việc web thu nhỏ ảnh và giới hạn 10 MB mỗi ảnh của gói Free.
- Gói Free có hạn mức tín dụng mỗi tháng cho dung lượng, băng thông và biến đổi ảnh; vượt thì Cloudinary tạm ngừng phục vụ tới tháng sau.
- Ảnh tải lên mà không lưu vào thẻ vẫn nằm trên Cloudinary, chưa được dọn tự động.
