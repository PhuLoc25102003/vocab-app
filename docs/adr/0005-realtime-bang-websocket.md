# ADR 0005: Realtime bằng WebSocket thuần

- **Trạng thái:** Đã chấp nhận
- **Ngày:** 2026-11-29

## Bối cảnh

Trang quản trị cần biết ai đang mở web và hoạt động lần cuối lúc nào. Trước đây trạng thái online được đoán từ lần gọi API trong 15 phút, nên người đã đóng web vẫn hiện online thêm tới 15 phút. Chuông thông báo hỏi lại server mỗi 60 giây, nên thông báo mới tới chậm tới một phút.

Web chạy trên Vercel và gọi API qua đường chuyển tiếp `/api/v1` (`docs/08-deploy.md`). Vercel không chuyển tiếp WebSocket, nên trình duyệt phải nối thẳng tới API trên Render.

Các lựa chọn đã xét:

- **WebSocket thuần** (`@nestjs/platform-ws`, gói `ws`): nhẹ, trình duyệt có sẵn `WebSocket`, không thêm gói vào web.
- **Socket.IO**: tự nối lại và có room, nhưng thêm khoảng 40 KB cho web và có giao thức riêng.
- **Server-Sent Events**: một chiều, đủ dùng, nhưng gửi token qua query string và mỗi tab giữ một kết nối HTTP.
- **Hỏi lại nhanh hơn**: đơn giản nhưng tốn request và vẫn không biết lúc đóng tab.

## Quyết định

- API mở WebSocket ở `/ws` (`REALTIME_WS_PATH`) trên cùng cổng HTTP. `PresenceGateway` (`modules/presence`) gắn thẳng `WebSocketServer` của gói `ws` vào sự kiện `upgrade` của HTTP server khi ứng dụng khởi động xong, không dùng `@WebSocketGateway` và `WsAdapter`: trên Render, gateway của Nest trả bắt tay 101 nhưng không gọi `handleConnection`, kết nối treo rồi rớt sau khoảng 20 giây. Client gửi `{ type: 'auth', token }` trong 10 giây đầu, token được kiểm như `AuthGuard` (chữ ký, hạn, khoá, `tokenVersion`). Sai thì đóng với mã `4401` và web làm mới token rồi nối lại. Origin phải nằm trong `CORS_ORIGINS`. Server ping 30 giây một lần, kết nối không trả pong thì bị cắt.
- Online nghĩa là còn ít nhất một kết nối mở (mỗi tab một kết nối). Dự phòng khi WebSocket không nối được (proxy, mạng trường học chặn, web bản cũ): gọi API trong 5 phút gần đây và chưa đóng kết nối sau lần đó thì vẫn online. Khi mở kết nối đầu và đóng kết nối cuối, server ghi `User.lastSeenAt` để thời điểm hoạt động cuối còn sau khi API khởi động lại.
- `RealtimeHub` (`common/realtime`) giữ kết nối theo người dùng. Service khác gọi `send(userId, event)`: thông báo mới gửi `{ type: 'notification' }`, ADMIN nhận `{ type: 'presence', userId, online, lastActiveAt }`.
- Web mở một kết nối cho mỗi tab (`lib/realtime.ts`), nối lại với thời gian chờ tăng dần tới 30 giây, và nối lại ngay khi có mạng hoặc quay lại tab. Địa chỉ lấy từ `NEXT_PUBLIC_WS_URL`. Không đặt biến này thì đổi `NEXT_PUBLIC_API_URL` sang `ws(s)` khi đó là địa chỉ đầy đủ. Chuông vẫn hỏi lại mỗi phút phòng khi mất kết nối.

## Hệ quả

- Trạng thái kết nối nằm trong bộ nhớ, nên chỉ đúng khi API chạy một instance (Render free hiện là một). Khi chạy nhiều instance cần chuyển `RealtimeHub` và `UserPresenceService` sang Redis pub/sub.
- Render free ngủ khi không có request. Kết nối WebSocket đang mở giữ server thức, đây là hành vi mong muốn khi có người dùng.
- Production phải đặt `NEXT_PUBLIC_WS_URL=wss://<tên>.onrender.com/ws` trên Vercel và build lại.
