# UI và design tokens

Tài liệu này là chuẩn thiết kế. Code giao diện chỉ dùng token theo vai trò (`bg-surface`, `text-danger`), không viết mã hex.

## Ý tưởng: vở ô li và mực tím

Lấy từ đồ dùng học tập của học sinh Việt Nam: giấy kẻ ô li, mực tím, bảng xanh, bút đỏ chấm bài, bút dạ quang, giấy than.

- **Điểm nhấn duy nhất:** flashcard. Mặt trước là giấy ô li thật (4 dòng li trong mỗi ô lớn), mặt sau là bảng xanh. Từ vựng đặt bằng chữ có chân như mục từ trong từ điển.
- **Chấm như thầy cô:** chế độ Viết gạch đỏ chỗ sai, ghi đáp án đúng màu xanh bên cạnh.
- **Mọi thứ khác yên tĩnh:** nền phẳng, không gradient. Bộ từ hiện bằng một thẻ dùng chung (`SetCardGrid`) ở mọi nơi để người dùng nhận ra ngay; danh sách khác (thẻ trong bộ, thành viên, người dùng) là các dòng kẻ như trang vở.
- **Một màn hình, một việc chính:** tối đa một nút primary trong mỗi vùng nhìn.
- **Chuyển động chỉ để phản hồi thao tác:** lật thẻ, báo đúng sai, hoàn thành phiên.

Tránh: nền oải hương với nút tím xanh kiểu SaaS, gradient trang trí, thẻ giống nhau xếp lưới, nhãn viết hoa toàn bộ, chuỗi thông tin nối bằng dấu chấm giữa.

## Bảng màu gốc

| Tên          | Light     | Dark      | Ý nghĩa                                 |
| ------------ | --------- | --------- | --------------------------------------- |
| Giấy vở      | `#FAFAF7` | –         | Nền trang, trắng trung tính             |
| Giấy than    | –         | `#16141B` | Nền tối, đen hơi ngả tím                |
| Mực đen      | `#211D2E` | `#F2EFF5` | Chữ chính                               |
| Dòng kẻ      | `#E3DFEC` | `#373240` | Viền nhẹ, ô lớn của vở                  |
| Mực tím      | `#5F1A9B` | `#C9A4F4` | Màu chính, tím mực nho thay vì tím xanh |
| Bảng xanh    | `#1F4D45` | `#1F4D45` | Mặt sau flashcard                       |
| Bút đỏ       | `#BF2A20` | `#FF8B7F` | Sai, lỗi                                |
| Bút xanh     | `#17774C` | `#5CD6A2` | Đúng                                    |
| Bút dạ quang | `#FFE14D` | `#FFE14D` | Highlight, streak                       |

## Token theo vai trò

Component chỉ dùng tên token. Cột tương phản ghi light / dark, đã đo theo công thức WCAG 2.x. Chữ cần ít nhất 4.5:1, viền điều khiển và icon cần ít nhất 3:1.

| Token             | Light        | Dark      | Dùng cho                                        | Tương phản                |
| ----------------- | ------------ | --------- | ----------------------------------------------- | ------------------------- |
| `--bg`            | `#FAFAF7`    | `#16141B` | Nền trang                                       | –                         |
| `--surface`       | `#FFFFFF`    | `#211E29` | Panel, input, mặt trước flashcard               | –                         |
| `--border`        | `#E3DFEC`    | `#373240` | Đường chia, viền trang trí, ô lớn               | Không dùng cho điều khiển |
| `--border-strong` | `#857E94`    | `#827B90` | Viền input, nút phụ, đáp án                     | 3.88 / 4.04 trên surface  |
| `--rule`          | `#F0EDF5`    | `#2A2632` | Dòng li nhỏ của `.paper-grid`                   | Chỉ trang trí             |
| `--text`          | `#211D2E`    | `#F2EFF5` | Chữ chính                                       | 15.69 / 16.04 trên bg     |
| `--text-muted`    | `#5F5A6E`    | `#B1ABBC` | Chữ phụ, placeholder                            | 6.33 / 8.19 trên bg       |
| `--primary`       | `#5F1A9B`    | `#C9A4F4` | Nút chính, link, tiến độ                        | 9.53 / 8.78 trên bg       |
| `--primary-hover` | `#4C1480`    | `#D9BDF8` | Hover của nút chính                             | 12.22 / 10.74 với chữ nút |
| `--primary-fg`    | `#FFFFFF`    | `#1B1424` | Chữ trên nút chính                              | 9.96 / 8.62               |
| `--primary-soft`  | `#F3EBFA`    | `#33264A` | Nền tag, mục đang chọn, hover nút phụ           | Chữ primary 8.58 / 6.66   |
| `--board`         | `#1F4D45`    | `#1F4D45` | Mặt sau flashcard                               | –                         |
| `--board-fg`      | `#F6F8F2`    | `#F6F8F2` | Chữ chính trên bảng                             | 8.90                      |
| `--board-muted`   | `#BFD6CC`    | `#BFD6CC` | Ví dụ, chữ phụ trên bảng                        | 6.21                      |
| `--danger`        | `#BF2A20`    | `#FF8B7F` | Chữ báo sai, lỗi form                           | 5.89 / 7.21 trên surface  |
| `--danger-mark`   | `#DE3A2E`    | `#FF8B7F` | Đường gạch, viền, icon sai                      | 4.42 / 7.21               |
| `--danger-soft`   | `#FCEDEA`    | `#43211F` | Nền đáp án sai                                  | Chữ danger 5.17 / 6.27    |
| `--success`       | `#17774C`    | `#5CD6A2` | Chữ báo đúng                                    | 5.56 / 9.04 trên surface  |
| `--success-mark`  | `#259A66`    | `#5CD6A2` | Viền, icon đúng                                 | 3.56 / 9.04               |
| `--success-soft`  | `#E6F5EE`    | `#173A2C` | Nền đáp án đúng                                 | Chữ success 4.94 / 6.91   |
| `--warning`       | `#92400e`    | `#fbbf24` | Cần chú ý: làm muộn, đang làm, máy chưa nghe rõ | –                         |
| `--warning-fg`    | `#ffffff`    | `#1f1400` | Chữ trên nền `--warning`                        | –                         |
| `--warning-soft`  | cam 16%      | vàng 15%  | Nền nhãn, khung nhắc; chữ dùng `--warning`      | –                         |
| `--highlight`     | `#FFE14D`    | `#FFE14D` | Highlight, streak                               | –                         |
| `--highlight-fg`  | `#211D2E`    | `#211D2E` | Chữ trên highlight, không đổi theo theme        | 12.60                     |
| `--focus`         | `#5F1A9B`    | `#C9A4F4` | Vòng focus 2px                                  | 9.53 / 8.78 trên bg       |
| `--overlay`       | xám nhạt 45% | đen 45%   | Nền mờ sau dialog, kèm blur 8 px                | –                         |

Quy tắc:

- Không dùng `-mark` cho chữ nhỏ.
- Giao diện sáng: `--primary` `#1d56d8`, `--danger` `#b91c1c`, `--success` `#0e6b64` đạt ít nhất 4.9:1 trên nền `-soft` đặt trên `bg`. Nhạt hơn là chữ trong nhãn trượt AA.
- E2E kiểm tra tương phản ở cả sáng và tối bằng cách lưu lựa chọn giao diện (`applyAuditView`), không dựa vào cài đặt hệ thống.
- Đúng và sai luôn kèm icon và chữ, không chỉ báo bằng màu.
- Chữ trên `bg-highlight` luôn dùng `text-highlight-fg`.
- Viền của input, nút phụ và đáp án luôn dùng `border-border-strong`.

## Typography

| Font                | Class           | Dùng cho                            | Lý do                                            |
| ------------------- | --------------- | ----------------------------------- | ------------------------------------------------ |
| Be Vietnam Pro      | `font-sans`     | Toàn bộ giao diện                   | Thiết kế cho tiếng Việt, dấu không chồng         |
| Literata (variable) | `font-card`     | Từ và nghĩa trên thẻ, ô nhập đáp án | Đọc rõ, mang cảm giác mục từ từ điển             |
| Noto Serif 400      | `font-phonetic` | Phiên âm IPA                        | Literata và Be Vietnam Pro thiếu nhiều ký tự IPA |

Nạp bằng `next/font/google`. Noto Serif đặt `preload: false` vì chỉ cần khi thẻ có phiên âm.

| Class            | Cỡ                     | Line-height | Weight | Dùng cho                           |
| ---------------- | ---------------------- | ----------- | ------ | ---------------------------------- |
| `text-hero`      | 44 đến 104 px, co giãn | 1.1         | 500    | Tiêu đề chính trang giới thiệu     |
| `text-display`   | 40 đến 72 px, co giãn  | 1.12        | 500    | Tiêu đề CTA và trang pháp lý       |
| `text-card`      | 36 đến 48 px, co giãn  | 1.2         | 500    | Từ ngắn trên flashcard             |
| `text-card-long` | 24 đến 32 px, co giãn  | 1.25        | 500    | Cụm từ dài hơn 24 ký tự, nghĩa dài |
| `text-h1`        | 28 đến 36 px, co giãn  | 1.25        | 700    | Tiêu đề trang, mỗi trang một       |
| `text-h2`        | 24 px                  | 32 px       | 600    | Tiêu đề mục                        |
| `text-h3`        | 18 px                  | 28 px       | 600    | Tên bộ từ, tiêu đề dialog          |
| `text-body`      | 16 px                  | 24 px       | 400    | Nội dung, input                    |
| `text-small`     | 14 px                  | 24 px       | 400    | Chú thích, thông tin phụ           |
| `text-tiny`      | 12 px                  | 20 px       | 500    | Badge, số đếm                      |

- Line-height là bội của 4 px và rộng hơn thông thường để dấu tiếng Việt không chạm dòng trên.
- Đoạn văn tối đa 65 ký tự mỗi dòng (`max-w-[65ch]`).
- Ô nhập tối thiểu 16 px để iOS không tự phóng to.
- Viết hoa chữ đầu câu. Không viết hoa toàn bộ, không tăng giãn chữ cho nhãn.
- Số đếm trong tiến độ và điểm dùng `tabular-nums`.

## Spacing, bố cục, bo góc

| Nhóm       | Giá trị                                                | Quy tắc                                                                                                                         |
| ---------- | ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| Spacing    | 4, 8, 12, 16, 24, 32, 48, 64 px (`1 2 3 4 6 8 12 16`)  | Trong component 8 đến 16, giữa các nhóm 24, giữa các mục 48                                                                     |
| Lề trang   | 16 px mobile, 24 px từ `md`, 32 px từ `lg`             | Không để nội dung chạm mép                                                                                                      |
| Độ rộng    | App 1120 px, vùng học và form 720 px, đoạn văn 65ch    | Trang form dùng `PageContainer width="narrow"`: khối 720 px căn giữa gồm cả tiêu đề; trang danh sách dùng hết 1120 px           |
| Breakpoint | `sm` 640, `md` 768, `lg` 1024, `xl` 1280               | Thiết kế từ 360 px trở lên                                                                                                      |
| Bo góc     | `sm` 4, `md` 8, `lg` 16, `menu` 20, `sheet` 28, `full` | Tag `sm`; input, panel `md`; nút `full`; flashcard `lg`; menu, ô chọn, toast `menu` (mục bên trong `2xl`); dialog, lịch `sheet` |
| Đổ bóng    | `shadow-raised`, `--glass-shadow`                      | `shadow-raised` cho flashcard; lớp nổi dùng `--glass-shadow` qua `.glass-overlay`                                               |
| Vùng bấm   | Tối thiểu 44 × 44 px                                   | Nút thường `min-h-11`, đáp án `min-h-12`                                                                                        |

## Chuyển động

| Token           | Giá trị                          | Dùng cho                                                               |
| --------------- | -------------------------------- | ---------------------------------------------------------------------- |
| `duration-fast` | 120 ms                           | Hover, nhấn                                                            |
| `duration-base` | 200 ms                           | Dialog, báo đúng sai                                                   |
| `duration-flip` | 450 ms                           | Lật thẻ                                                                |
| `ease-standard` | `cubic-bezier(0.2, 0.8, 0.2, 1)` | Mọi chuyển động                                                        |
| `ease-glide`    | `cubic-bezier(0.16, 1, 0.3, 1)`  | Lớp nổi mở ra, bong bóng tab, thanh dưới trượt: nhanh lúc đầu, dừng êm |

Các duration về 0 khi người dùng bật `prefers-reduced-motion`, lúc đó thẻ đổi mặt ngay. Không animate khi tải trang.

## Trạng thái component

| Component            | Mặc định                                                                   | Hover               | Focus                   | Disabled                  |
| -------------------- | -------------------------------------------------------------------------- | ------------------- | ----------------------- | ------------------------- |
| Nút chính            | `bg-primary text-primary-fg`                                               | `bg-primary-hover`  | Vòng 2px, cách 2px      | `opacity-50`, không click |
| Nút phụ              | `border-border-strong bg-surface`                                          | `bg-primary-soft`   | Như trên                | Như trên                  |
| Input                | `border-border-strong bg-surface`                                          | `border-text-muted` | `border-primary` + vòng | Nền `bg`                  |
| Đáp án               | `border-border-strong bg-surface`                                          | `bg-primary-soft`   | Vòng focus              | –                         |
| Đáp án đúng          | Viền 2px `success-mark`, nền `success-soft`, chữ `success`, icon ✓         | –                   | –                       | –                         |
| Đáp án sai           | Viền 2px `danger-mark`, nền `danger-soft`, chữ `danger` gạch ngang, icon ✗ | –                   | –                       | –                         |
| Dòng trong danh sách | `border-b border-border`, cao tối thiểu 64 px                              | `bg-primary-soft`   | Vòng focus              | –                         |

Nút đang gửi giữ nguyên kích thước, hiện vòng xoay và khoá bấm lại.

## Bốn trạng thái dữ liệu

| Trạng thái | Cách hiển thị                                                                                                        |
| ---------- | -------------------------------------------------------------------------------------------------------------------- |
| Loading    | Skeleton đúng hình nội dung. Sau 3 giây thêm "Máy chủ đang khởi động, có thể mất khoảng 30 giây."                    |
| Empty      | Một câu nói tình trạng và một hành động chính                                                                        |
| Error      | Nói việc gì không làm được, cách xử lý, và nút "Thử lại". Lỗi form đặt ngay dưới ô nhập, nối bằng `aria-describedby` |
| Success    | Nội dung thật. Sau thao tác, thông báo ngắn cùng tên với hành động                                                   |

Xoá mềm dùng thông báo có nút "Hoàn tác" thay cho hộp xác nhận. Chỉ xác nhận khi không hoàn tác được. API chưa có endpoint khôi phục bộ từ, nên hiện tại xoá bộ từ phải xác nhận.

## Màn hình học

- Ẩn điều hướng, chỉ còn nút thoát, tiến độ dạng đường kẻ cao 4 px và số `12/40`.
- Vùng học rộng tối đa 720 px. Trên mobile, hành động chính nằm ở nửa dưới màn hình.
- Phím tắt: `Space` lật thẻ, `1` đến `4` chọn đáp án, `Enter` gửi. Chỉ gợi ý phím tắt trên thiết bị có bàn phím.
- Nút trộn thẻ `ShuffleToggle` (6.18): Đặt trên thanh tiêu đề `StudyFrame` cạnh tiến độ, kích thước `h-8 px-2.5`, icon `Shuffle` (bật - mặc định) và `ListOrdered` (tắt).
- Dialog cảnh báo trình duyệt `UnsupportedSpeechDialog` (6.18): Modal hiển thị khi trình duyệt không hỗ trợ Web Speech API trong chế độ Luyện nói, gợi ý trình duyệt phù hợp.
- Chữ nhỏ trên `.paper-grid` đặt trên nền `bg-surface` để dòng kẻ không cắt qua chữ.
- Nút phát âm nằm cố định một vị trí trên thẻ, không làm lật thẻ khi bấm.
- Mưa từ (7.12): khung chơi luôn là bầu trời đêm ở cả light và dark, dùng nhóm token `--game-*`:

| Token               | Light                 | Dark                 | Dùng cho                          |
| ------------------- | --------------------- | -------------------- | --------------------------------- |
| `--game-sky-top`    | `#0b1533`             | `#04070f`            | Đỉnh trời, mặt đất, thành phố     |
| `--game-sky-bottom` | `#1d3a7a`             | `#0f1f42`            | Chân trời                         |
| `--game-ink`        | `#f1f5f9`             | như light            | Chữ trên khung chơi, thân máy bay |
| `--game-ink-muted`  | `#a5b4cf`             | như light            | Ô chữ chưa gõ, dấu câu tự điền    |
| `--game-panel`      | `rgb(10 18 40 / .84)` | `rgb(6 10 22 / .86)` | Thẻ nghĩa, HUD, thanh gõ          |
| `--game-steel`      | `#475569`             | như light            | Cánh máy bay, thân drone          |
| `--game-glow`       | `#38bdf8`             | như light            | Tia laser, lưới mặt đất, viền thẻ |

Tailwind có `bg-game-sky`, `bg-game-panel`, `text-game-ink`, `text-game-ink-muted`, `border-game-glow`. Chữ đã gõ và mục tiêu đang khoá dùng `--highlight`, mục tiêu lớn dùng `--danger`.

- Ô chọn ảnh `ImagePicker` (7.83), dùng chung cho ảnh thẻ và ảnh bìa: khung ảnh là nút duy nhất, bấm mở `Menu` (tìm, tải, dán, gỡ), không xếp nhiều nút cạnh ảnh. Từ `md` là khung ảnh (thẻ 4:3 rộng `w-44` bên phải các ô nhập, ảnh bìa 16:9 ở cột phải, chia 6:4 với ô Tên và Mô tả), bút sửa nền `bg-scrim/60` ở góc; dưới `md` là một hàng gồm ảnh nhỏ, chữ và bút. Chưa có ảnh thì viền đứt. Hướng dẫn dán chỉ hiện một lần ở đầu danh sách thẻ.
- Trường bắt buộc: truyền `required` cho `FormField`, `TextareaField`, `SelectField` để hiện dấu sao `text-danger` sau nhãn; dấu sao nằm ngoài `label` và `aria-hidden` để tên ô không đổi.
- Ảnh bìa bộ từ (7.52): trên thẻ bộ từ, ảnh phủ cả thẻ, chữ đặt trên lớp phủ tối nên luôn sáng ở cả light và dark:

| Token              | Light và dark  | Dùng cho                                                                                             |
| ------------------ | -------------- | ---------------------------------------------------------------------------------------------------- |
| `--scrim`          | `rgb(8 12 24)` | Lớp phủ trên ảnh: `bg-linear-to-t from-scrim/90 via-scrim/75 to-scrim/60`, nền nút "⋯" `bg-scrim/60` |
| `--on-scrim`       | `#f8fafc`      | Tên bộ từ trên ảnh                                                                                   |
| `--on-scrim-muted` | `#d5dceb`      | Mô tả, số thẻ, ngày trên ảnh                                                                         |

Bàn phím trong game của Mưa từ: phím `bg-game-sky`, viền `border-game-glow/30`, chữ `text-game-ink`, lúc bấm đổi sang `bg-game-glow/25` và `text-highlight`. Phím cao 48 px; 10 phím một hàng nên ở 360 px mỗi phím rộng khoảng 30 px, là ngoại lệ có chủ ý của quy tắc vùng bấm 44 px, giống bàn phím của điện thoại.

## Giọng văn trên giao diện

- Nút nói rõ việc sẽ xảy ra: "Lưu bộ từ", "Bắt đầu ôn", "Nhập danh sách từ"; không dùng "Submit", "OK".
- Một hành động giữ một tên xuyên suốt: nút "Lưu bộ từ" → thông báo "Đã lưu bộ từ".
- Lỗi nói rõ sai gì và cách sửa: "Dòng 12 thiếu nghĩa. Thêm nghĩa hoặc xoá dòng này."
- Trang trống mời hành động: "Chưa có bộ từ nào. Tạo bộ đầu tiên hoặc nhập từ file."
- Xưng hô "bạn", câu ngắn, thân thiện với học sinh. Không xin lỗi dài dòng, không dùng từ kỹ thuật.

## Cấm trong code

Class màu mặc định của Tailwind (`bg-purple-600`, `text-red-500`, `text-white`), mã hex trong `.tsx`, `style={{ color }}` cố định, cỡ chữ mặc định (`text-sm`, `text-2xl`), bo góc và đổ bóng ngoài token. Theme đã xoá các giá trị mặc định này nên Tailwind không sinh ra class tương ứng.

## Token trong code

Token nằm trong `apps/web/src/app/globals.css`, font nạp trong `apps/web/src/app/layout.tsx`. Khi đổi token, sửa `globals.css` và bảng trong tài liệu này cùng commit.

## Đã điều chỉnh so với spec gốc

| Hạng mục           | Cũ                             | Mới                                                                              | Lý do                                          |
| ------------------ | ------------------------------ | -------------------------------------------------------------------------------- | ---------------------------------------------- |
| Màu chính          | `#5B3FD1` tím xanh             | `#5F1A9B` tím mực                                                                | Gần màu mực thật, tách khỏi kiểu SaaS phổ biến |
| Nền                | Oải hương lạnh, dark xanh chàm | Giấy trung tính, dark giấy than                                                  | Cùng lý do                                     |
| Viền điều khiển    | `--border`, chỉ 1.35:1         | Thêm `--border-strong`, 3.88:1                                                   | WCAG 1.4.11 yêu cầu 3:1                        |
| Chữ trên highlight | `--text`, chỉ 1.18:1 ở dark    | Thêm `--highlight-fg`, 12.60:1                                                   | Sửa lỗi đọc không được ở dark                  |
| Token mới          | –                              | `primary-hover`, `rule`, `board-muted`, `danger-soft`, `success-soft`, `overlay` | Đủ cho trạng thái component                    |
| Font thẻ           | Lexend                         | Literata                                                                         | Tạo cá tính từ điển                            |
| Phiên âm           | Không quy định                 | Noto Serif                                                                       | Đủ ký tự IPA, đã kiểm tra trên trình duyệt     |
| Thang chữ          | h1 30, h2 22, card 40          | h1 28–36, h2 24, card 36–48                                                      | Thang rõ hơn, co giãn theo màn hình            |
| Bo góc             | 6, 10, 16                      | 4, 8, 16                                                                         | Bội của 4, chỉ flashcard và dialog bo lớn      |
| `.paper-grid`      | Ô vuông 24 px                  | Ô 32 px, 4 dòng li 8 px                                                          | Đúng cấu trúc vở ô li                          |
| Danh sách          | Không quy định                 | Bộ từ dùng lưới thẻ chung, danh sách khác dùng dòng kẻ                           | Bộ từ trông giống nhau ở mọi trang (2.29)      |
| Biến CSS           | `--dur-*`, `--font-be-vietnam` | `--duration-*`, `--font-be-vietnam-pro`                                          | Khớp code hiện tại                             |
| Theme Tailwind     | Giữ bảng mặc định              | Xoá màu, cỡ chữ, bo góc, đổ bóng mặc định                                        | Lỗi dùng sai lộ ra ngay                        |

## Phân trang

Danh sách có thể dài hơn một màn hình thì phân trang bằng `Pagination` (`components/common/pagination.tsx`), không tải hết rồi bắt cuộn mãi: nút Trước, Sau (viền `border-strong`, 44 px) và "Trang x/y" ở giữa; chỉ có một trang thì ẩn. Cả cụm luôn nằm giữa, dưới danh sách, ở mọi trang; dòng "1–20 trên 134" của `ListPager` ở mép trái từ 640 px, trên điện thoại nằm ngay trên cụm nút (#531).

- Danh sách chính của trang (bộ từ, Khám phá, lớp, người dùng, bài đã giao, học sinh, lớp đã tham gia) để số trang trong URL bằng `hrefFor` để nút quay lại và tải lại giữ đúng trang. Hai danh sách trên cùng trang dùng tham số riêng và giữ tham số của nhau (trang lớp: `page` cho học sinh, `apage` cho bài đã giao).
- Danh sách nằm trong một phần của trang đã tải đủ dữ liệu (thẻ trong trang bộ từ và trang công khai, 50 thẻ một trang) đổi trang bằng `onPageChange`, rồi cuộn về đầu danh sách. `ol` có `start` để số thứ tự liền mạch, nhãn "Thẻ 51 đến 100 trên 120".
- Không có ngoại lệ cho trình soạn bộ từ: danh sách thẻ cuộn theo trang, nút lưu dính bằng `FormActionBar` (#528).

## Chữ dài

Tên bộ, mô tả, tên người dùng, tên lớp, thư mục và thuật ngữ do người dùng nhập, có thể là chuỗi rất dài không có dấu cách (đường dẫn, từ ghép). Không để chữ tràn khỏi thẻ, hàng hay menu và không để trang cuộn ngang ở 360 px.

- `body` có `overflow-wrap: break-word` làm lưới an toàn cho khối thường.
- Trong hàng `flex` hoặc `grid`, phần tử chứa chữ có `min-w-0`. Chữ được xuống dòng thì dùng `wrap-anywhere` (vì `break-words` không giảm độ rộng tối thiểu của phần tử flex, chữ vẫn đẩy hàng rộng ra).
- Cần gọn thì cắt dòng: tên trên thẻ bộ từ `line-clamp-2`, mô tả `line-clamp-1` hoặc `line-clamp-2`, tên trong menu, cột thư mục, đường dẫn thư mục và mục kéo thả dùng `truncate`.
- Kiểm tra bằng chuỗi 120 ký tự không dấu cách ở 360 px: `document.documentElement.scrollWidth` phải bằng 360.

## Ô chọn

Dùng `Select` trong `components/ui/select.tsx`, không viết `select` trần. Component giữ thẻ `select` gốc để form, bàn phím, trình đọc màn hình và bộ chọn trên điện thoại vẫn đúng, chỉ thay giao diện. Trình duyệt hỗ trợ `appearance: base-select` thì danh sách lựa chọn dùng `--surface`, `--border`, `--shadow-raised`, mục được chọn có dấu tích màu `--primary` (lớp `select-styled` trong `globals.css`).

Trên màn hình di động (< 640 px), khi các ô chọn nằm chung hàng (như trong `ListToolbar`), chữ hiển thị trong `select` dùng `text-small` (14 px) kèm `truncate`, chiều cao cố định `min-h-11`, tuyệt đối không để nhãn dài rớt dòng làm phình chiều cao ô và lệch hàng với ô bên cạnh (GAP-35).

## Khung danh sách

Danh sách có thể dài (bài tập, lớp, học sinh, kết quả) dùng `ListPanel` trong `components/common/list-panel.tsx` (việc 5.29): viền `border-strong`, nền `surface`, bo `lg`; đầu khung là tiêu đề `text-h3` kèm tổng số và nút hành động; hàng công cụ `ListToolbar` gồm tab trạng thái (link trong URL, kèm số), ô tìm co giãn chiếm phần còn lại và các ô lọc, sắp xếp bọc trong `ListFilter` để có bề rộng cố định (176 px, `wide` 224 px); chân `ListPager` ghi "1–20 trên N" kèm phân trang. Bốn trạng thái nằm trong thân khung; đang lọc mà không có kết quả dùng `ListNoMatch` có nút "Xoá bộ lọc". Ở 360 px ô tìm một hàng, các ô lọc chia đều hàng dưới; các nhãn lựa chọn trong ô lọc phải ngắn gọn ("Mới nhất" / "Newest"), không bẻ đôi từ làm lệch chiều cao. Bộ lọc, ô tìm và số trang luôn nằm trong URL.

## Thanh điều hướng dưới (Bottom navigation) trên mobile

Dùng `AppNav` trong `components/common/app-nav.tsx`: cố định đáy màn hình dưới 768 px (`fixed inset-x-0 bottom-0 z-30`), viền trên `border`, nền `surface`, padding đáy theo vùng an toàn của điện thoại `pb-[env(safe-area-inset-bottom)]`.

- 5 tab chia đều bằng lưới `grid-cols-5`, mỗi ô rộng khoảng 72 px ở màn hình 360 px.
- Vùng bấm mỗi tab tối thiểu 48 px (`min-h-16`), icon ở trên, nhãn ở dưới.
- Icon 5 mục điều hướng lấy từ Phosphor (`@phosphor-icons/react`): mục thường kiểu nét đậm (`bold`), mục đang mở kiểu đặc (`fill`). Mọi chỗ khác vẫn dùng Lucide, không trộn Phosphor vào.
- Nhãn tab phải **luôn luôn là 1 dòng duy nhất** (`whitespace-nowrap`, `truncate`, cỡ `text-tiny`), không để từ có dấu cách rớt dòng ("Review today" hay "Ôn hôm nay" bị ngắt thành 2 dòng làm lệch icon lên cao và méo chiều cao thanh nav). Nhãn hiển thị trên mobile ưu tiên từ ngắn gọn (tiếng Anh: "Review", tiếng Việt: "Ôn tập").

## Ô chọn có tìm kiếm

Ô chọn có thể quá 8 lựa chọn (bộ từ, lớp, ngôn ngữ) dùng `Combobox` trong `components/common/combobox.tsx`, không đặt thêm một ô "Tìm…" cạnh ô chọn. Ô nhập chính là ô chọn: bấm hoặc focus thì mở danh sách và bôi đen chữ để gõ đè, gõ thì lọc không phân biệt dấu và hoa thường, phím lên xuống đổi mục (`aria-activedescendant`), Enter chọn mà không gửi form, Esc đóng danh sách và giữ giá trị cũ (không đóng modal), không khớp thì ghi "Không có kết quả". Danh sách nền `surface`, viền `border`, `shadow-raised`, cao tối đa 256 px rồi cuộn, mục cao tối thiểu 44 px, mục đang trỏ nền `primary-soft`, mục đã chọn có dấu tích `primary`, có thể có dòng phụ `text-muted` (ví dụ "12 thẻ · Riêng tư"). Ô chọn ngắn, cố định giữ `Select`.

- `keywords` trên mỗi mục: chữ tìm được nhưng không hiện, ví dụ tên và email giáo viên của lớp để ô "Tìm theo tên lớp hoặc giáo viên" tìm đúng.
- `inline`: danh sách nằm trong luồng trang thay vì nổi lên. Mọi ô chọn trong hộp thoại có thân cuộn được (Xếp lớp, Giao bài) dùng `inline` để danh sách không bị cắt; hộp thoại chỉ cao thêm khi danh sách mở, không chừa sẵn khoảng trống.
- `debounceMs`: chờ ngừng gõ rồi mới lọc, mặc định 250 ms cho mọi ô chọn (`COMBOBOX_DEBOUNCE_MS`), 0 là lọc ngay; bấm Enter trước khi hết thời gian chờ vẫn chọn theo chữ vừa gõ. Hook dùng chung `useDebouncedValue` trong `lib/use-debounced-value.ts`.

## Ô ngày giờ

Dùng `DateTimeField` trong `components/common/date-time-field.tsx`, không dùng `input type="datetime-local"` hay `type="date"` vì ô gốc hiện theo ngôn ngữ máy (`mm/dd/yyyy`, AM/PM) và màu của trình duyệt.

- `fieldset` có `legend` là nhãn. Hàng trên: ô ngày (`aria-label="Ngày"`, gõ `dd/mm/yyyy`, nhận cả `-` và `.`), nút biểu tượng lịch 44 px, ô giờ (`aria-label="Giờ"`, 24 tiếng, gõ `2130` hay `9` cũng được, rời ô thì chuẩn hoá thành `21:30`). Ngày không có thật hoặc giờ sai thì ô có `aria-invalid`.
- Hàng dưới là chip chọn nhanh cao 44 px, viền `border`, rê chuột viền `primary` nền `primary-soft`: Hết hôm nay, Ngày mai, 1 tuần (đều 23:59) và Không có hạn.
- Lịch nằm trong phần tử `popover="auto"` nên ở lớp trên cùng, không bị cắt trong hộp thoại có thanh cuộn; Esc và bấm ra ngoài thì đóng. Đặt ngay dưới nút lịch, canh phải theo nút, thiếu chỗ thì lên trên, luôn cách mép màn hình 8 px. Rộng 312 px nên vừa 360 px.
- Lịch (`Calendar` trong `components/common/calendar.tsx`, dùng lại được): tiêu đề "Tháng 11, 2026" giữa hai nút Tháng trước, Tháng sau; tuần bắt đầu thứ Hai (T2 đến CN); ô ngày 44 px. Ngày chọn nền `primary` chữ `primary-fg`, hôm nay viền `primary` chữ `primary` (`aria-current="date"`), ngày trước `disablePast` hoặc `minDay` mờ 40% và không bấm được. Phím mũi tên đi qua ngày (lên xuống một tuần), Enter chọn; chọn xong lịch đóng và focus về ô ngày.
- Giá trị nằm trong ô ẩn `name` dạng `YYYY-MM-DDTHH:mm` theo giờ máy (rỗng khi không có hạn, `invalid` khi gõ sai), nơi dùng đổi sang ISO trước khi gửi.
- Không gọi `new Date()` lúc render: ngày hôm nay chỉ đọc khi bấm chip hoặc mở lịch, vì Next cấm giá trị thay đổi theo thời điểm khi prerender.

## Danh sách thẻ khi tạo và sửa bộ từ

Các thẻ xếp thẳng trong trang, không có khung cuộn riêng: khung cũ giữ cú vuốt lại nên trên điện thoại hay bị kẹt (#528). Bộ nhiều thẻ vẫn nhẹ vì mỗi thẻ có `content-visibility: auto`. Nút "Lưu bộ từ" và "Huỷ" nằm trong `FormActionBar` (`components/common/form-action-bar.tsx`) dính ở mép dưới, trên điện thoại nằm trên thanh điều hướng và ẩn khi bàn phím mở. "Thêm thẻ" ở cuối danh sách; thêm xong focus vào ô Từ của thẻ mới và trang tự cuộn tới đó.

## Thẻ bộ từ

Bộ từ ở Bộ từ, Khám phá, "Bộ từ gần đây" của Tổng quan và Ôn hôm nay dùng khung `SetCardShell` trong `components/common/set-card-shell.tsx`; danh sách bộ từ của feature sets bọc nó trong `SetCardGrid`.

- Lưới `SetCardList` đổi cột theo bề rộng vùng chứa (`@container`), không theo màn hình, để thẻ rộng gần bằng nhau ở mọi trang (trang Bộ từ có cột thư mục nên hẹp hơn): 1 cột, 2 cột từ 448 px, 3 cột từ 768 px, 4 cột từ 1024 px; khoảng cách 12 px.
- Thẻ gọn: viền `border-strong`, nền `surface`, bo `md`, padding 12 px, cao tối thiểu 112 px. Hàng đầu là tên bộ chữ thường đậm tối đa 2 dòng, thao tác (nút 44 px) ở góc phải cùng hàng; mô tả `text-small` `text-muted` 1 dòng; hàng cuối `text-small` `text-muted` gồm nhãn (phạm vi hoặc "Đến hạn"), số thẻ, ngày cập nhật dạng `20/11/2026` (`library`, chữ "Cập nhật" cho trình đọc màn hình và trong `title`) hoặc tác giả (`community`). Thiếu chỗ thì ngày hoặc tác giả xuống dòng.
- Cả thẻ bấm được nhờ link phủ toàn thẻ (vùng bấm luôn trên 44 px), thao tác nằm trên lớp link. Hover đổi viền sang `primary` và nền `primary-soft`.
- Skeleton dùng cùng lưới, mỗi ô cao 112 px.

## Trang Ôn hôm nay

Đầu trang là khối tóm tắt nền `board`, chữ `board-fg` và `board-muted`, bo `lg`, padding gọn gàng `p-4 sm:p-6 md:p-8`: số thẻ đến hạn cỡ `text-card` (co giãn vừa phải, không chiếm trọn màn hình đầu trên mobile lẫn PC), số bộ có thẻ đến hạn, chọn chế độ ôn (`ReviewModePicker`) và nút chính nền `board-fg` chữ `board` "Ôn bộ đầu tiên".

Quy chuẩn chọn chế độ ôn tập (chống nhảy layout - zero layout shift trên cả PC và mobile):

- Áp dụng đồng bộ trên **toàn bộ kích thước màn hình (cả Desktop/PC lẫn Mobile)**: Các chip chế độ ôn xếp trong hàng `flex flex-wrap gap-2`, kích thước gọn gàng (`h-9` hoặc `min-h-9`, padding vừa vặn).
- **Tuyệt đối không làm thay đổi bề rộng chip khi bật hoặc tắt lựa chọn**: Dùng một ô chỉ báo (indicator/badge) có kích thước cố định (`w-5 h-5`) bên trong chip cho cả 2 trạng thái (khi chưa chọn: vòng tròn rỗng mờ; khi chọn: số thứ tự ôn `1`, `2` trong vòng tròn). Tránh việc chèn/xoá text đột ngột làm chip phình to/co lại gây giật và xô lệch các chip xung quanh (GAP-35).
- Nút "Chọn tất cả" / "Chỉ Flashcard" đặt thành hàng điều khiển riêng biệt hoặc giữ chiều rộng ổn định để không đẩy lệch các chip chế độ.

Dưới đó "Khi nào thẻ đến hạn ôn?" là `details` trông như nút: viền `border-strong`, icon thông tin màu `primary`, chữ "Xem cách tính" và mũi tên xoay 180° khi mở, nền `primary-soft` khi rê chuột; nội dung là bốn bước lịch ôn xếp hai cột. Bộ đến hạn dùng `SetCardShell` với nhãn "Đến hạn", số thẻ đến hạn và nút "Ôn ngay".

## Thao tác thẻ bộ từ và Context Menu

Dùng `ContextMenu` trong `components/ui/context-menu.tsx` (Radix Context Menu) cho thao tác chuột phải trên desktop và `Menu` trong `components/ui/menu.tsx` (Radix Dropdown Menu) qua nút ba chấm ⋯ trên thẻ:

- **Trên desktop:** Người dùng chuột phải vào bất kỳ vị trí nào trên thẻ bộ từ để mở menu ngữ cảnh nổi tại toạ độ con trỏ chuột.
- **Trên mobile / thiết bị cảm ứng:** Vì màn hình cảm ứng không có chuột phải và thao tác ấn giữ (long-press) khó khám phá, mỗi thẻ luôn có nút biểu tượng ba chấm ⋯ (`MoreHorizontal`, vùng bấm 44 px) ở góc trên bên phải cạnh tên thẻ. Chạm vào nút ⋯ mở menu dạng dropdown chứa trọn vẹn toàn bộ các thao tác như chuột phải.
- **Thẻ tại trang Bộ từ (`/sets`):** Danh mục thao tác gồm:
  1. _Bắt đầu học:_ Chuyển nhanh vào lộ trình học của bộ từ (`/sets/:id`).
  2. _Sửa bộ từ:_ Mở trang chỉnh sửa (`/sets/:id/edit`).
  3. _Chuyển vào thư mục:_ Menu con (submenu) liệt kê danh sách thư mục cá nhân kèm lựa chọn "Chưa xếp thư mục" để chuyển nhanh ngay tại chỗ.
  4. _Nhập thêm thẻ:_ Dẫn tới trang import thẻ cho bộ này (`/sets/import?setId=:id`).
  5. _Sao chép liên kết:_ Lưu URL bộ từ vào clipboard kèm toast thông báo.
  6. _Tạo bản sao:_ Nhân bản bộ từ vào tài khoản cá nhân.
  7. _Xoá bộ từ:_ Mục cảnh báo màu đỏ (`danger`), bấm sẽ mở hộp thoại xác nhận xoá an toàn `ConfirmDialog`.
- **Thẻ tại trang Khám phá (`/explore`):** Cả chuột phải và nút ⋯ cung cấp: Bắt đầu học (Học thử nếu là khách), Sao chép về thư viện, Sao chép liên kết.

## Thư mục trên trang Bộ từ

Trang Bộ từ chia hai cột từ 1024 px: cột thư mục rộng 240 px dính khi cuộn (`FolderPanel`) và danh sách bộ từ. Cột thư mục có "Tất cả bộ từ", "Chưa xếp thư mục" và từng thư mục kèm số bộ; danh sách cuộn riêng, cao tối đa vừa màn hình; có ô lọc khi hơn 6 thư mục; nút biểu tượng tạo thư mục mở ô đặt tên ngay trên cột. Thư mục đang mở có viền và nền `primary`, icon thư mục mở, `aria-current="page"`. Dưới 1024 px cột thành hàng chip cuộn ngang trên danh sách.

Khi mở một thư mục, phía trên danh sách có thanh `FolderHeader`: đường dẫn "Bộ từ › tên thư mục" kèm số bộ, menu ba chấm (đổi tên tại chỗ, xoá qua hộp thoại) và nút đóng về Tất cả. Thư mục đang mở nằm trong URL (`?folder=`). Nút "Tạo bộ từ" và "Nhập từ file" trên đầu trang tự động nhận biết thư mục đang mở (`?folder=...`); khi tạo mới hoặc nhập xong, bộ từ tự động được gán vào thư mục đó; bấm Huỷ đưa người dùng quay lại đúng thư mục đang xem.

Thanh tìm kiếm và sắp xếp:

- **Trang Bộ từ:** Sắp xếp theo Mới cập nhật (`-updatedAt`), Mới tạo (`-createdAt`), Tên từ A đến Z (`title`). Dưới 640 px xếp 2 hàng; từ 640 px chung 1 hàng.
- **Trang Khám phá:** Hỗ trợ tìm kiếm theo từ khoá kèm thanh chọn sắp xếp theo Mới cập nhật (`-updatedAt`), Mới tạo (`-createdAt`), Tên từ A đến Z (`title`), Nhiều thẻ nhất (`-cardCount`).

Kéo thả (`FolderDndArea`, thư viện `@dnd-kit/core`): mỗi thẻ có tay nắm chấm dọc 44 px cạnh nút thư mục (chỉ hiện trên màn hình từ 768 px `hidden md:flex`, ẩn trên cảm ứng/mobile để không vướng thao tác chạm và tránh nhầm với cuộn trang; mobile dùng menu ⋯ chuyển thư mục). Chuột kéo sau 8 px. Khi đang kéo, mọi thư mục nhận thả có viền gạch `primary`; thư mục dưới con trỏ đổi nền `primary`, chữ `primary-fg`. Lớp nổi đi theo con trỏ là chip tên bộ từ có đổ bóng `shadow-raised`. Thả vào "Chưa xếp thư mục" là gỡ khỏi thư mục. Tay nắm ẩn khỏi trình đọc màn hình và không nhận focus vì nút thư mục trên thẻ đã làm cùng việc bằng bàn phím.

## Thanh trên và điều hướng

- Thanh trên của mọi trang là `TopBar` (`components/common/top-bar.tsx`): dính liền mép trên, tràn hết bề ngang, viền dưới, không bo tròn, nền kính mờ `.glass-bar` (`bg` 88%, blur 20 px; Android nền đặc). Nhãn nút trên thanh phải ngắn ("Vào học", "Đăng nhập"); thiếu chỗ thì tên thương hiệu co lại, trang không được tràn ngang. Từ 768 px tới dưới 1024 px (điện thoại quay ngang, máy tính bảng) thanh có `AppNav` chỉ hiện biểu tượng (`Logo withNav`).
- Dưới 768 px, `BottomNav` là thanh kính `.glass-overlay` dính liền đáy, tràn hết bề ngang. Mục đang mở là nút kính tròn 52 px (`.glass-button-tint`) nổi tách khỏi thanh, mép thanh lõm cong ôm nút với khe hở đều 8 px. Đổi mục thì nút trượt bằng `transform`, khe trượt bằng `mask-position` (tấm kính giữ đúng bề rộng màn hình, rộng quá trình duyệt bỏ làm mờ), theo `--ease-glide` (tắt khi giảm chuyển động). Không dùng thư viện. Từ 768 px điều hướng nằm trên `TopBar` (`AppNav`).

Giao diện mặc định là sáng cho mọi người, không theo cài đặt hệ thống; người đã chọn tối thì giữ tối (`lib/theme.ts`).

## Lớp nổi Liquid Glass

Menu, menu chuột phải, ô chọn có tìm kiếm, lịch, toast, hộp thoại dùng `.glass-overlay` trong `globals.css`:

- Nền `--surface-overlay` (lớp tạm thời `.glass-pop` phủ `surface-solid` 88% để chữ `text-muted` đạt AA khi nằm trên ảnh) kèm vệt sáng chéo `--glass-sheen`, `backdrop-filter: blur(30px) saturate(1.9)` để nội dung phía sau chỉ còn là mảng màu, chữ trên kính luôn rõ.
- Viền `--glass-shadow`: mép trên và trái sáng gắt (`--glass-highlight`, `--glass-rim`), mép phải và dưới hắt nhẹ, quầng trong `--glass-thickness` tạo độ dày kính, viền tóc `--glass-hairline` và bóng đổ hai tầng.
- Không thêm `border`, `bg-surface` hay `shadow-*` cùng `.glass-overlay` vì utility sẽ đè viền kính.
- Bo góc đồng tâm: khung `rounded-menu` đệm `p-1.5`, mục bên trong `rounded-2xl`. Hộp thoại và lịch `rounded-sheet`.
- `.glass-pop`: hiện dần và nở nhẹ từ 96% trong 260 ms từ điểm bấm (`origin-(--radix-…-transform-origin)`, `--ease-glide`), không giãn quá để chữ không bị kéo méo (#528); đóng ngay. Tấm đáy dưới 640 px thêm `.glass-sheet` để trượt từ mép dưới trong 380 ms. Giảm chuyển động thì tắt hết.
- Menu và dropdown chỉ làm mờ phần nằm ngay sau chính nó. Chỉ hộp thoại (modal) mới làm mờ cả trang: `::backdrop` phủ `--overlay` (sáng: xám nhạt 45%, tối: đen 45%) kèm `backdrop-blur-sm backdrop-saturate-125`.
- Vân nước `--glass-texture` đang tắt (`none`) ở mọi máy: ảnh SVG nhiễu fractal nặng CPU khi trang có nhiều nút.
- Không dùng bộ lọc SVG (`url(#…)`) trong `backdrop-filter`. Bộ lọc khúc xạ `#liquid-glass` cũ bị tính lại ở mỗi khung hình khi lớp nổi phóng to nên mở hộp thoại trên máy tính khựng, trong khi nền lớp nổi phủ 88% nên gần như không thấy sóng (#528).
- Đổi sáng tối (`revealTheme` trong `lib/use-theme.ts`): màu mới mở ra thành hình tròn từ nút vừa bấm trong 700 ms bằng View Transitions API. Trong lúc đó `html[data-theme-changing]` tắt `transition` của mọi phần tử. Trình duyệt chưa hỗ trợ hoặc giảm chuyển động thì đổi ngay.
- Nút (`Button`) cũng là kính, bo `rounded-full`: `primary` là `.glass-button-tint` (kính nhuộm `primary` 96% để chữ `primary-fg` đạt AA, vân nước trắng `--glass-texture-tint`), `secondary` là `.glass-button` (kính trong, viền `--glass-shadow-sm`), `ghost` là `.glass-button-ghost` (trong suốt, hiện kính khi rê chuột, focus hoặc đang mở menu), `danger` là kính trong viền `danger-mark` và lớp rê chuột `--glass-hover: var(--danger-soft)`. Nhấn xuống lún `scale: 0.96`, tắt khi giảm chuyển động.
- Hiệu năng: chỉ phần tử có nội dung chuyển động phía sau mới làm mờ nền (`backdrop-filter`): `.glass-overlay` cho header, thanh điều hướng, thanh dính, menu, hộp thoại. Nút, `.glass-surface` và `.paper-grid` nằm trên nền trơn nên không blur (trông như nhau, mà blur bắt trình duyệt tính lại cho từng phần tử ở mỗi khung hình cuộn). Đo cuộn trang Khám phá nhân 12 lần nội dung: từ 38 ms xuống 17 ms mỗi khung hình. Màn hình cảm ứng (`pointer: coarse`) bỏ vân nhiễu SVG `--glass-texture`. Android (`html[data-lite]`) dùng nền gần đặc thay cho `backdrop-filter` ở các thanh dính (`.glass-overlay`, `.glass-bar`), vì web không phân biệt được máy yếu với máy mạnh; lớp nổi tạm thời (`.glass-pop`) vẫn là kính mờ.
- Mọi nút bấm viết tay cũng dùng các lớp này, bo `rounded-full` (ô lớn như đáp án, thẻ chế độ học `rounded-2xl`): mục đang chọn trong một nhóm lựa chọn (mục tiêu ngày, ngôn ngữ, lộ trình giao bài) `glass-button-tint`, còn lại `glass-button-ghost`; chip, ô đáp án trắc nghiệm và ghép cặp, nút ngày gợi ý `glass-button` (trạng thái đúng sai chỉ đổi `border-*` và `bg-*`, vân và viền kính giữ nguyên); mục điều hướng trên header và thanh dưới là `glass-button-ghost`, mục đang mở (`aria-current="page"`) tự hiện bong bóng kính. Nút có màu nền riêng như chip chế độ trên khối `board` dùng `.glass-rim`: giữ màu, chỉ thêm viền sáng, vệt sáng và vân nước. Không đặt `shadow-*` hay `ring-*` cùng lớp kính. Link chữ gạch chân giữ là link.
- Tab và bộ lọc (thanh điều hướng, Bài tập / Học sinh, Còn hạn / Hết hạn / Tất cả, tab quản trị, danh sách thư mục): tab là `glass-button-ghost relative isolate`, tab đang chọn chứa `GlassTabIndicator` (`components/ui/glass-tabs.tsx`), cả nhóm bọc `GlassTabGroup`. Đổi tab thì bong bóng kính trượt và co giãn rồi dừng êm theo `--ease-glide` (Web Animations API). Mọi tab và bộ lọc dùng kính trong với chữ `text-primary` (#528); màu nhuộm để dành cho nút hành động chính, nên không dùng cho tab. Danh sách lọc tại chỗ (không qua URL) truyền `onSelect` thay `href` cho `ListToolbar`. Tab đang chọn cần `aria-current="page"` hoặc `aria-pressed="true"` để ghost không vẽ thêm kính khi rê chuột. Nhóm tab chuyển giữa các route phải nằm trong `layout.tsx` dùng chung (ví dụ `app/(app)/admin/layout.tsx` chứa nút quay lại, tiêu đề và `AdminNavTabs`), không đặt trong từng `page.tsx`: trang bị thay thì thanh tab bị tạo lại và bong bóng không có vị trí cũ để trượt. Nút quay lại (`BackLink`) là `glass-button` bo tròn.

## Menu thao tác

Dùng `Menu`, `MenuContent`, `MenuItem`, `MenuRadioItem` trong `components/ui/menu.tsx` (Radix Dropdown Menu), không tự viết danh sách nổi. Mục cao tối thiểu 44 px, nền `primary-soft` khi được chọn bằng chuột hoặc bàn phím, mục xoá dùng `danger` và đặt cuối sau một đường kẻ. Menu tự cuộn khi dài hơn khoảng trống trên màn hình.

Có từ hai thao tác trở lên mới gộp vào nút ba chấm; chỉ có một thì để thẳng nút đó, vì menu một mục chỉ thêm một lần bấm (#531). Quy tắc này dùng cho đầu trang, dòng của bảng và thẻ bộ từ. Thao tác ít dùng như nhập thêm thẻ, tải về máy, xoá nằm trong menu. Thông tin có thể đổi nhanh như thư mục là chip trên dòng thông tin, bấm để mở menu chọn.

`MenuChip` trong `MenuRadioGroup` là bộ lọc dạng viên ngay trong menu. Bảng thông báo dùng nền đặc `bg` (`surface` trong mờ, chữ phía sau sẽ xuyên qua) vì là danh sách để đọc, cao `min(32rem, 65dvh)` để luôn chừa chỗ bấm ra ngoài; dòng chưa đọc có nền `primary-soft`, chữ đậm, biểu tượng màu theo nhóm và chấm `primary`, dòng đã đọc chữ `text-muted`, biểu tượng xám.

`PageHeader` tự áp dụng quy tắc trên trong `HeaderActions`: từ 640 px hiện đủ nút; trên điện thoại một nút thì đứng cạnh tiêu đề, từ hai nút gộp vào nút ba chấm. Nút truyền vào phải nhận `variant`, `className` và sự kiện từ ngoài. Chữ trên nút đầu trang ngắn, tối đa ba từ ("Quản lý", "Tạo lớp", "Vào kiểm tra"), vì tiêu đề đã nói đang ở trang nào.

## Hộp thoại xác nhận

Mọi thao tác xoá hoặc không hoàn tác được (xoá bộ từ, thư mục, thẻ đã có nội dung, đăng xuất mọi thiết bị, xoá tài khoản) hỏi lại bằng `ConfirmDialog` trong `components/common/confirm-dialog.tsx`. Không thay nội dung tại chỗ bằng câu hỏi vì làm xô lệch bố cục.

- Dùng thẻ `dialog` gốc với `showModal()`: khoá focus trong hộp thoại, Esc và bấm nền `overlay` thì huỷ, đóng xong focus trở về nút đã mở. Render qua portal ra `body` để form của hộp thoại không lồng trong form của trang.
- Tiêu đề nói rõ xoá gì (`Xoá bộ từ "Hương 1"?`), mô tả nói hậu quả. Nút huỷ nhận focus đầu tiên. Nút xác nhận dùng biến thể `danger` của `Button` (viền `danger-mark`, nền `danger-soft`, chữ `danger`, đạt AA ở cả hai theme) và hiện vòng quay khi đang xoá; lúc đó không đóng được hộp thoại.
- Lỗi từ máy chủ hiện ngay trong hộp thoại, không đóng. Trường cần nhập thêm (mật khẩu khi xoá tài khoản) đặt trong hộp thoại.
- Ở 360 px hai nút xếp dọc, nút xác nhận ở trên; từ 640 px xếp ngang, nút xác nhận bên phải.
- Dòng thẻ trống mới thêm được xoá ngay, không hỏi.
- Rời trang tạo, sửa bộ từ hoặc nhập từ file khi còn dữ liệu chưa lưu dùng `useUnsavedGuard` (`components/common/use-unsaved-guard.tsx`): link và nút quay lại trong app hiện hộp thoại "Rời trang khi chưa lưu?" với "Ở lại" và "Rời trang"; đóng tab hoặc tải lại dùng hộp thoại mặc định của trình duyệt qua `beforeunload`. Không dùng `window.confirm`.

## Hộp thoại form

Form ngắn (khoảng dưới 6 trường: tạo, sửa lớp, tham gia lớp, thư mục, đổi tên, đổi mật khẩu, khoá tài khoản, ẩn bộ từ, giao bài) mở trong `FormDialog` (`components/common/form-dialog.tsx`). Không chèn form vào giữa trang vì đẩy nội dung xuống và làm vỡ bố cục, không mở trang riêng cho form ngắn. Ngoại lệ: trình soạn dài như tạo, sửa bộ từ và nhập từ file giữ trang riêng.

- `FormDialog` và `ConfirmDialog` dùng chung khung `Dialog` trong `components/ui/dialog.tsx`: thẻ `dialog` gốc với `showModal()`, render qua portal ra `body`, Esc và bấm nền `overlay` xin đóng, đóng xong focus về nút đã mở.
- Bố cục: đầu có tiêu đề `text-h3`, mô tả `text-small` `text-muted` và nút đóng biểu tượng 44 px (`aria-label="Đóng"`), ngăn với thân bằng viền `border`; thân cuộn riêng (`overscroll-contain`); chân có lỗi máy chủ (`FormError`) rồi hai nút Huỷ (`secondary`) và nút gửi (`primary`, vòng quay khi đang gửi).
- Chiều cao luôn theo nội dung, không đặt cố định; thân form cuộn khi dài hơn khung. Từ 640 px: căn giữa, cỡ `md` rộng tối đa 560 px (mặc định) hoặc `lg` 720 px (form có danh sách hoặc hai cột, ví dụ giao bài), cao tối đa `100dvh - 4rem`, bo `lg`. Dưới 640 px: tấm đáy rộng hết màn hình, bo hai góc trên, cao tối đa `100dvh - 2rem`; hai nút xếp dọc, nút gửi ở trên, chân chừa vùng an toàn của điện thoại.
- Mở thì focus ô nhập đầu tiên (hoặc phần tử có `data-autofocus`). Đang gửi thì không đóng được.
- Đã nhập (`dirty`) mà đóng bằng Esc, nền, nút đóng hoặc Huỷ thì hỏi "Bỏ nội dung đang nhập?" với "Nhập tiếp" và "Bỏ nội dung". Chưa nhập thì đóng ngay.
- Gửi form trong hộp thoại dừng lan sự kiện để không gửi form của trang bên dưới.

## Trang Tài khoản

Hai cột từ 1024 px: cột trái 280 px là thẻ hồ sơ dính khi cuộn (chữ cái đầu trong vòng tròn 64 px nền `primary`, tên `text-h3`, email `text-muted`, nhãn vai trò); cột phải là các nhóm dạng thẻ (viền `border`, nền `surface`, bo `lg`): Hồ sơ, Bảo mật, Giọng đọc và Xoá tài khoản (viền `danger-mark`, tiêu đề `danger`). Mỗi nhóm gồm các dòng "nhãn, giá trị, nút" ngăn bằng viền. Sửa tên và đổi mật khẩu mở `FormDialog`; tài khoản Google ghi "Đăng nhập bằng Google" thay cho mật khẩu. Dưới 1024 px xếp một cột. Quản lý người dùng chỉ nằm trong menu tài khoản.

## Lộ trình "Bắt đầu học"

Nút chính "Bắt đầu học" trên trang bộ từ mở `/sets/:id/study/path`, chạy lần lượt Xem thẻ → Trắc nghiệm → Ghép cặp → Luyện viết (`PATH_STEPS` trong `features/study/path-steps.ts`). Dòng mô tả dưới tiêu đề "Chọn cách học" nói rõ thứ tự này. Trong phiên, dưới thanh tiến độ có hàng chip các bước: bước đã xong viền và nền `primary-soft` kèm dấu tích, bước đang học nền `primary` chữ `primary-fg` (`aria-current="step"`), bước sau viền `border` chữ `text-muted`. Màn kết quả mỗi bước có nút chính "Bước tiếp: <tên bước>"; bước cuối có hộp viền `primary` chúc mừng đã đi hết lộ trình. Bước không dùng được với bộ từ thì tự bỏ qua. Flashcard là một ô trong lưới chế độ như các chế độ khác.

## Phản hồi khi học

Đúng dùng lớp `feedback-correct` (nảy nhẹ 200 ms), sai dùng `feedback-wrong` (rung ngang 240 ms), định nghĩa trong `globals.css` và tắt khi `prefers-reduced-motion`. Chuyển động chỉ đi kèm icon và chữ, không thay chúng.

## Nút micro khi luyện nói

Nút tròn 64 px viền 2 px `primary`. Chờ nói: nền `primary-soft`, icon micro màu `primary`, tên "Bấm để nói" (hoặc "Thử lại"), chú thích dưới nút "Bấm micro rồi đọc to từ" màu `text-muted`. Đang nghe: nền `primary`, icon vuông dừng màu `primary-fg`, tên "Dừng nghe", lớp `mic-listening` toả vòng `primary` 1,2 giây lặp lại; chú thích đổi thành icon micro kèm "Đang nghe… hãy đọc to từ" màu `primary` trong vùng `role="status"`. Giảm chuyển động thì không toả, thay bằng viền ngoài 4 px `primary-soft` đứng yên. Chỉ có một nút đổi vai trò nên focus bàn phím không mất; bấm Dừng hoặc rời câu thì huỷ lần nghe, không báo lỗi.

## Thẻ thống kê trên trang Tổng quan 3 vai trò

Dùng chung cho `StatsOverview` (học sinh), `TeacherOverview` và `AdminOverview` (GAP-36). Mỗi thẻ là một `div` trong `<dl>`, thứ tự DOM là `<dt>` nhãn, `<dd>` số, `<dd>` chú thích rồi icon, để trình đọc màn hình đọc nhãn trước số. Vị trí hiển thị do grid quyết định: `grid grid-cols-[1fr_auto] items-center gap-x-2 gap-y-1.5`.

- Khung: `rounded-lg border border-border-strong bg-surface p-4 sm:p-5`, hover đổi viền `hover:border-primary/60` với `transition-colors duration-fast`. Không bóng, không phóng to.
- Hàng 1: số `text-h2 font-bold tabular-nums text-text` (`col-start-1 row-start-1`), icon 32 px `size-8 rounded-md` (`col-start-2 row-start-1`), icon `size-4`, `aria-hidden`.
- Hàng 2: nhãn `font-medium text-text` (`col-span-2 row-start-2`).
- Hàng 3 (không bắt buộc): chú thích `text-small text-text-muted` (`col-span-2 row-start-3`), ví dụ "+3 mới", quy tắc tính từ đã thuộc.
- Màu icon chỉ lấy từ token, theo nghĩa của số liệu:

| Nhóm        | Nền + màu icon                   | Học sinh        | Giáo viên      | Admin             |
| ----------- | -------------------------------- | --------------- | -------------- | ----------------- |
| Chính       | `bg-primary-soft text-primary`   | Từ đã thuộc     | Lớp học        | Người dùng        |
| Kết quả tốt | `bg-success-soft text-success`   | Trả lời hôm nay | Tỉ lệ đúng hạn | Hoạt động 30 ngày |
| Cần chú ý   | `bg-highlight text-highlight-fg` | Chuỗi ngày      | Bài đang mở    | Phiên học         |
| Trung tính  | `bg-bg text-text-muted`          | Đang học        | Học sinh       | Bộ từ             |

Số định dạng theo locale bằng `Intl.NumberFormat`.

## Khối Ôn hôm nay và ôn nối tiếp nhiều chế độ

- Khối tóm tắt (`ReviewSummary`): nền `bg-board`, chữ `text-board-fg`, chữ phụ `text-board-muted`, `rounded-lg p-4 sm:p-5`. Mobile xếp dọc, từ `md` chia hai cột `md:flex-row md:items-center md:justify-between`. Tiêu đề "Đến hạn hôm nay" `text-tiny uppercase tracking-wider`, số thẻ `text-h1 font-bold tabular-nums`.
- Chip chế độ (`ReviewModePicker`): `rounded-full h-9 px-3 text-small font-medium`. Đang chọn `border-board-fg bg-board-fg text-board shadow-xs`, giữ nguyên độ đậm chữ, chưa chọn `border-board-muted/60 text-board-fg hover:border-board-fg hover:bg-board-muted/20`. Badge thứ tự `size-5` luôn chiếm chỗ (chưa chọn thì chữ trong suốt) để chip không đổi kích thước. Chip nhìn cao 36 px cho gọn ở 360 px, lớp `after:` (`relative after:absolute after:inset-x-0 after:-inset-y-1`) nới vùng bấm lên 44 px, vừa khít khoảng cách hàng `gap-2` nên vùng bấm các hàng không chồng nhau (6.9).
- Nút "Chọn tất cả" / "Chỉ Flashcard" nằm cạnh legend, `min-h-11 text-tiny underline`.
- Nút "Ôn bộ đầu tiên": `rounded-full min-h-11 px-5 font-semibold bg-board-fg text-board shadow-sm hover:bg-surface`, icon `Play` đặc `size-3.5 fill-current`. Hiệu ứng nhấn `motion-safe:active:scale-[0.98]` tắt khi giảm chuyển động.
- Thanh bước (`ReviewSteps`) truyền vào prop `header` của `StudyShell`, cùng kiểu với `PathSteps` của lộ trình: pill `rounded-full border px-2.5 py-0.5 text-small`. Đã xong `border-primary bg-primary-soft text-primary` kèm icon `Check` và chữ ẩn "đã xong", đang học `border-primary bg-primary font-semibold text-primary-fg` với `aria-current="step"`, chưa tới `border-border text-text-muted`.
- Màn kết quả chế độ cuối: dòng `ReviewFinished` `rounded-md border border-primary bg-primary-soft p-3 font-medium text-primary` kèm icon `PartyPopper`.

## Thao tác thẻ bộ từ và quyền quản trị (Admin)

- **Kéo thả toàn bộ thẻ (`SetCardShell`):** Sử dụng `@dnd-kit/core` để kéo thẻ trực tiếp vào cây thư mục ở cột bên trái (`FolderPanel`). Toàn thẻ có con trỏ `cursor-grab active:cursor-grabbing`. Tối ưu hiệu năng cao: chỉ thẻ bản sao ảo (`DragOverlay`) được mount qua React Portal và di chuyển bằng GPU hardware acceleration (`transform: translate3d`), hoàn toàn không gây re-render hay lag layout của danh sách thẻ trong DOM. Ngưỡng kích hoạt: click chuột bình thường (< 8 px) mở chi tiết bộ từ (`Link`), giữ và rê (>= 8 px) bắt đầu kéo.
- **Ngăn xung đột kéo thẻ:** Vùng nút ba chấm ⋯ (`actions`) có `onPointerDown={(e) => e.stopPropagation()}` để thao tác bấm mở menu trên mobile/desktop không bị kéo nhầm thẻ.
- **Giao diện thẻ gọn gàng:** Loại bỏ nút chuyển thư mục rời rạc trên thẻ để tránh trùng lặp; thao tác chuyển thư mục được đưa hoàn toàn vào menu chuột phải và menu ba chấm ⋯. Bỏ nút sao chép đường dẫn riêng ở dòng meta của chi tiết bộ từ, tích hợp vào menu ba chấm ⋯ (`actions.copyLink`).
- **Ghim thanh điều hướng (Sticky Header):** Thanh menu header được ghim cố định ở đầu trang (`sticky top-0 z-20 border-b border-border bg-surface/95 backdrop-blur-sm`) trên cả mobile và desktop để người dùng luôn truy cập nhanh được các mục điều hướng và thông tin tài khoản. Ngược lại, tiêu đề trang (`PageHeader`) không sticky trên mobile nhằm tối ưu diện tích dọc cho nội dung.
- **Ghim tiêu đề bảng dữ liệu (Sticky Table Header):** từ 1280 px, `DataTableHeader` ghim theo trang ngay dưới thanh trên (`xl:top-16`), nền `surface-solid`. `DataTableContainer` không được tạo vùng cuộn ở bề rộng này vì `sticky` sẽ bám vào khung thay vì trang; 1024–1279 px cho cuộn ngang phòng khi cột không vừa. Dưới 1024 px không có tiêu đề cột: xem mục Dòng danh sách trên điện thoại. Không để người dùng vuốt ngang mới đọc hết một dòng. Bảng lồng trong bảng thêm `className="static"` cho tiêu đề.
- **Dòng danh sách trên điện thoại (#531):** không để thông tin tự rớt dòng (`flex-wrap`), vì dòng dài ngắn khác nhau sẽ lệch nhau.
  - _Bảng_ (`DataTableCell`): mỗi dòng chia 12 phần, từng ô chọn chỗ bằng `phone={{ span, end, top, last }}`, tổng một hàng là 12. Ô cuối hàng bám mép phải (`end`), ô thao tác ở góc trên bên phải (`top`, sẵn trong `RowActions` và `ROW_LEAD`), ô không truyền `phone` trọn một hàng. Số đứng một mình phải có `label`; ô `align="right"` thì nhãn nằm trên số để các số thẳng cột.
  - _Danh sách không có cột_: `RowLines` gồm hai hàng, tên và giá trị chính ở hàng trên, thông tin phụ và hạn hoặc ngày ở hàng dưới.
  - Tên xuống tối đa hai dòng (`ROW_TITLE_CLASS`), thông tin phụ một dòng rồi cắt. Trạng thái bình thường như "Đang hoạt động" không cần nhắc lại ở bảng người dùng, lý do khoá hoặc ẩn có hàng riêng.
  - Ngày và giờ lấy từ `lib/format-date.ts`.
- **Tìm kiếm tức thì với Debounce 300ms:** Mọi ô tìm kiếm danh sách (`SetSearchForm`, `ListToolbar`) loại bỏ nút submit thủ công, tích hợp debounce 300ms tự động cập nhật kết quả khi gõ và ấn Enter để tìm kiếm tức thì. Cả hai dùng chung `lib/use-debounced-search.ts`: từ khoá đã gửi thì không gửi lại, nếu không người dùng bấm sang trang khác sẽ bị kéo về trang tìm.
- **Cuộn ngang thanh tab lọc:** Các tab lọc danh mục và trạng thái (`ListToolbar`, `AdminClasses`, `ClassDetail`) sử dụng `overflow-x-auto no-scrollbar py-0.5 sm:flex-wrap` kèm `shrink-0 whitespace-nowrap`, không bao giờ bị rớt dòng lộn xộn trên màn hình hẹp.
- **Cân đối chế độ học & Kỹ năng trên mobile:** `ReviewModePicker` chia 3 chế độ/hàng trên PC và 2 chế độ/hàng trên mobile; `StudyModeGrid` hiển thị 1 cột duy nhất trên mobile (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-3`) để tránh bẻ đôi từ ngữ ("Flashca\nrd").
- **Chuẩn hóa nút Sao chép mã lớp (`JoinCodeBadge`):** Dùng chung component dạng pill bo góc tím nhạt (`bg-primary-soft`, `text-primary`, icon `Copy` -> `Check` khi sao chép kèm toast) giữa bảng ngoài và trang chi tiết lớp học.
- **Quyền Admin và Chủ sở hữu trên thẻ và chi tiết bộ từ:**
  - _Bộ từ của chính mình:_ Người dùng (kể cả Admin) quản lý bộ từ của mình bằng nút chuyển đổi trạng thái Công khai $\leftrightarrow$ Riêng tư (`makePublic` / `makePrivate`), không hiển thị nút "Ẩn bộ từ" vì không cần tự kiểm duyệt bộ từ của bản thân.
  - _Bộ từ của người khác:_ Quản trị viên (`ADMIN`) có lựa chọn "Ẩn bộ từ" (icon `EyeOff`, kiểu `danger`) để xử lý các bộ từ vi phạm cộng đồng.
- **Thứ tự nút hành động trên trang chi tiết:** Nút overflow menu ba chấm `[...]` luôn nằm ở ngoài cùng bên phải của thanh công cụ (`[Sửa bộ từ]` → `[Chuyển thành Riêng tư/Ẩn bộ từ]` → `[...]`), tuân thủ chuẩn UX phân cấp hành động từ chính đến phụ và menu mở rộng. Người xem mở từ Khám phá có nút "Quay lại Khám phá" đưa về đúng trang xuất phát.
- **Khung danh sách (`ListPanel`) không tự cuộn (#528):** trang là vùng cuộn dọc duy nhất. Khung cũ có `max-height` cùng `overscroll-contain` nên con trỏ nằm trên bảng thì lăn chuột trang đứng yên, kể cả khi bảng ngắn. Đổi bộ lọc, ô tìm hoặc số trang dùng `placeholderData: keepPreviousData` và truyền `busy={query.isPlaceholderData}`: dữ liệu cũ ở nguyên chỗ và mờ đi, không thay bằng khung chờ. Không đặt `key` theo từ khoá cho `ListToolbar` (dựng lại ô tìm làm mất con trỏ); `router.push` khi lọc luôn kèm `{ scroll: false }`. Từ 1024 px tab và ô tìm nằm chung một hàng nếu đủ chỗ.
- **Khung trống không lồng thẻ (#528):** `EmptyState` nằm trong khung có `data-panel` (`ListPanel`, bảng xếp hạng) tự bỏ viền, nền và bóng. Khối thay cho cả trang thì truyền `headingTag="h1"`.
- **Nút quay lại** luôn ghi "Quay lại <tên trang>"; nút "Giao bài" ở mọi nơi dùng icon `Send`; menu "⋯" dùng `MoreHorizontal` trong nút tròn.
- **Thao tác trên dòng của bảng (#528):** tối đa một nút có chữ cho việc chính của bảng (ví dụ "Xếp lớp"), còn lại nếu từ hai thao tác thì gộp vào menu ba chấm `RowMenu`, chỉ một thì để nút biểu tượng. Dòng mở ra dòng con dùng `RowExpander`: chỉ hiện mũi tên, bấm đâu trên dòng cũng mở, dòng không có gì để mở thì không có mũi tên. Điện thoại đặt nút này ở góc trên bên phải của dòng.
- **Chống rớt dòng nút bấm & Chỉ báo trạng thái trực tuyến:** Mọi nút bấm thuộc `buttonVariants` (`components/ui/button.tsx`) được gắn sẵn `whitespace-nowrap` ngăn chặn hiện tượng gãy đôi chữ ("Đăng \n nhập") khi bị co ép trên màn hình hẹp di động (360 px). Bảng quản trị người dùng tích hợp chấm chỉ báo và badge Online/Offline (`isOnline`: xanh `bg-success`, offline `bg-border/90`), đi cùng hộp thoại `RecentStudySetsDialog` xem danh sách bộ từ học gần đây.
- **Điều khiển tốc độ đọc trực tiếp trên chế độ học (`SpeechRateToggle`):** Bỏ ô chọn tốc độ trong mục Giọng đọc của trang Tài khoản để tránh việc người học phải rời phiên học. Thay vào đó, thanh công cụ của `StudyFrame` tích hợp nút `SpeechRateToggle` hiển thị `1.0x` / `0.8x` để chuyển đổi tức thì giữa bình thường và đọc chậm, cùng các nút `AudioButton` hỗ trợ nghe chậm (`withSlow`) trực tiếp trên thẻ từ. `AudioButton` chỉ có biểu tượng (nút tròn 44 px, tên ở `aria-label`) để không chiếm chỗ của từ; khối chữ đứng cạnh dùng `max-w-full flex-1` (không `min-w-0`) nên từ dài đẩy nút xuống dòng thay vì bị bẻ đôi.

## Màu trong email

Mail không đọc được CSS variable, nên `apps/api/src/infrastructure/mail/mail-layout.ts` chép màu token ở chế độ sáng vào `MAIL_COLORS`, giữ nguyên độ trong (`rgba`) để thẻ kính giống `.glass-surface`, kèm màu phẳng dự phòng cho ứng dụng mail bỏ qua độ trong. Quầng sáng nền, viền sáng của kính và vệt sáng trên nút là lớp tô thêm, thiếu thì mail vẫn đọc tốt. Logo là ảnh `apps/web/public/mail/logo.png` (Gmail không hiện SVG), xuất lại khi đổi `LogoMark`. Đổi token ở `globals.css` thì sửa cả bảng này.

## Trang giới thiệu

Hero nền ô li (`.landing-grid`, kẻ bằng `--rule`), nội dung đặt giữa, bên dưới là thẻ mẫu bấm lật được, tự chấm và thấy lịch ôn được hẹn (`HeroCardDemo`). Các mục trải hết chiều ngang, xen nhịp nền trang, `bg-surface` (lộ trình 10 bước) và `landing-sky` (Mưa từ). Nội dung trong mỗi dải canh lề như header: `max-w-[1120px] px-4 md:px-6 lg:px-8`. Chỉ hero có hiệu ứng khi tải trang, không có marquee.

Khi người dùng không bật giảm chuyển động (`useScrollMotion`), ba mục Lịch ôn, Mười chế độ và Mưa từ gộp thành hành trình cuộn `Journey` (GSAP ScrollTrigger, cuộn mượt bằng Lenis, chỉ nạp ở trang giới thiệu): khung ghim một màn hình, thẻ remember đi qua lịch ôn, đổi mặt qua 5 chế độ rồi trời tối dần thành Mưa từ. Sau hành trình, dải `.landing-dusk` chuyển trời đêm về nền trang để không có vạch cắt. CTA có thẻ đóng dấu "Đã thuộc" khi cuộn tới. Bật giảm chuyển động thì trang về các mục tĩnh rời nhau, đủ nội dung.

Trang giới thiệu chạy ở cả light và dark, giữ nút đổi giao diện. Tiêu đề hero `text-hero` đặt giữa, cụm chính có vệt bút dạ quang `.landing-mark` quét qua một lần khi tải. Thẻ trên sân khấu dùng `.landing-card` (nền `--stage-card`: trắng ở light, `#161a23` ở dark; viền sáng, quầng `--primary`), phía sau có `.landing-glow`. CTA là khối `bg-highlight` chữ `text-highlight-fg`.

Trang đăng nhập, đăng ký và trang pháp lý dùng chung `MarketingShell` với landing (`bare` bỏ nút đăng nhập trên header ở trang auth). Trang auth trên màn rộng chia hai cột: `AuthShowcase` (tiêu đề dạ quang, thẻ phát sáng) và khung form `landing-card`; `PageHeader` trong khung form bỏ khung kính riêng. Trang pháp lý có tiêu đề `text-display`, mục lục dính bên trái từ `lg`, mỗi mục có số màu `primary`.
