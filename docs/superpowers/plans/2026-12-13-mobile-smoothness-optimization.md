# Master Plan: Design System Unification, All-Device Responsive & Peak Smoothness (`apps/web`)

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` (recommended) or `superpowers:executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Đồng bộ toàn bộ hệ thống màu sắc, design token và component trùng lặp của `apps/web`; hoàn thiện responsive chuẩn mực trên **mọi thiết bị** (điện thoại 320px–430px, màn gập/tablet 640px–1024px, desktop/ultrawide 1280px–1920px+); và tối ưu hiệu năng/hiệu ứng ở mức tối đa (~200–250 KB JS giảm trên tải đầu, 60/120fps trên điện thoại tầm trung) mà vẫn giữ trọn vẻ đẹp **Liquid Glass** sắc nét.

**Architecture:** Kế hoạch gồm 7 Task độc lập (cộng Task 0 đo baseline), đi theo thứ tự từ nền móng lên lớp trên: (1) Sửa token vỡ & đồng bộ UI primitives để mọi màn hình nói chung một ngôn ngữ thị giác → (2) Chuẩn hóa nền tảng mobile-native, safe-area & sửa lỗi `Dialog` → (3) Hoàn thiện responsive đa thiết bị (phone, tablet, desktop/ultrawide, 11 chế độ học, bảng dữ liệu) → (4) Tối ưu hiệu ứng Liquid Glass GPU & 60/120fps (animation, cuộn, Word Rain) → (5) Tinh gọn thư viện nặng (`motion`/`lenis`/`@dnd-kit`/`context-menu` theo lựa chọn đã chốt) → (6) Core Web Vitals (ảnh Cloudinary `srcSet`, INP bộ từ lớn, Dashboard lazy) → (7) Kiểm chứng tự động đa thiết bị & so sánh trước/sau.

**Tech Stack:** Next.js 16.4.6 (App Router, Turbopack, React Compiler), React 19.3, Tailwind CSS v4, Radix Dropdown/Slot, TanStack Query, Sonner, Vitest, Playwright + `@axe-core/playwright`.

**Reference Docs & ADRs:**

- `docs/05-ui-tokens.md` (cần đồng bộ lại bảng màu Cobalt/Graphite Glass khớp `globals.css`)
- `docs/06-conventions.md` (quy tắc `t()`, boundaries, file ≤ 300 dòng, strict TS)
- `docs/perf-audit-2026-11-27.md` (baseline & `e2e/zz-perf.spec.ts`)
- `docs/adr/0003-da-ngon-ngu-bang-i18next.md` (giữ i18next cookie, không đổi URL)
- `docs/adr/0004-hoat-anh-bang-motion.md` (cập nhật nếu chọn phương án thay `motion` bằng CSS FLIP)

## Global Constraints

- Mọi chuỗi hiển thị mới trong `.tsx` phải đi qua `t()` (`useTranslation`) — `npm run lint` chạy `scripts/check-hardcoded-vi.mjs`.
- Không dùng class màu/cỡ chữ mặc định đã bị reset trong `@theme inline` (`bg-muted`, `bg-surface-elevated`, `bg-accent`, `text-white`, `text-xs`..`text-6xl`). Mọi component chỉ dùng semantic token trong `globals.css`.
- Không đặt `shadow-*` hoặc `ring-*` đè lên `.glass-surface` / `.glass-overlay` (tránh phá viền khúc xạ kính).
- Không vô hiệu hóa zoom (`user-scalable=no`, `maximum-scale=1`) — chống iOS Safari tự zoom bằng `font-size >= 16px` trên input/select/textarea ở thiết bị cảm ứng.
- Gate hover bằng `@media (hover: hover) and (pointer: fine)`; không dùng `transition-all`; không animate thuộc tính gây layout/paint trên đường nóng (scroll/tap/loop).
- Không sửa/xóa các script đo tạm `apps/web/e2e/zz-*.spec.ts`.
- Mọi task kết thúc bằng `npm run typecheck -w @vocab/web`, `npm run lint -w @vocab/web`, và `npm run test -w @vocab/web` xanh 100%.

## Review Focus

1. **40 class Tailwind v4 bị vô hiệu ngầm (`bg-surface-elevated`, `bg-muted/20`, `bg-accent/20`, `text-white`, `text-5xl`/`text-6xl`):** Sau Task 1, grep toàn bộ `apps/web/src` phải trả về `0` class ngoài `@theme inline`; mọi huy hiệu vai trò, số liệu hero và khung ảnh phải hiển thị đúng màu và đúng cỡ chữ ở cả Light và Dark mode.
2. **Tablet `640px–1023px` (iPad Portrait / Split View / Foldables):** `AppNav` không còn 5 icon trần không nhãn ở `768px–1023px`; `Toaster` không che `BottomNav` ở `600px–767px`; `/sets` không còn `cursor-grab` / `TouchSensor` mồ côi khi `FolderPanel` ẩn.
3. **iOS Safari bàn phím ảo trong 11 chế độ học:** Ảnh minh họa ở `WriteMode`/`ClozeMode` tự ẩn khi `data-typing="true"`; `StudyFrame` đệm đủ 4 cạnh safe-area và thu theo `visualViewport` trên iOS; `WordRainGame` chơi mượt không tràn ở 320px dọc lẫn 667×375 ngang.
4. **Liquid Glass đẹp mà nhẹ GPU:** Bỏ double-blur trên `<dialog>`, thay `--glass-texture` SVG fractal thành tile WebP tĩnh ~2 KB, thay `mask-position` động trên `BottomNav` bằng `transform` GPU, thêm `html[data-lite]` cho `.select-styled::picker(select)`.
5. **Bộ từ lớn (200–2.000 thẻ) & tải đầu trên 4G:** Không còn portal `<dialog>` ẩn hàng loạt trong `document.body`, `CardFields` chỉ dùng 1 `ImageSearchDialog` dùng chung, `CardMasteryBadge` tra `Map` `O(1)`, cả 7 `<img>` đều tối ưu Cloudinary + `srcSet`.

---

## Task 0: Đo Baseline Mobile (390px) & Desktop (1280px)

**Files:**

- Run: `apps/web/e2e/zz-perf.spec.ts`

- [ ] **Step 1: Chạy baseline ở mobile 390px và desktop 1280px (CPU 4×)**

Run (từ `apps/web`):

```powershell
$env:PERF_W='390'; $env:PERF_CPU='4'; $env:PERF_PAGES='/,/dashboard,/sets,/review'; npx playwright test e2e/zz-perf.spec.ts
$env:PERF_W='390'; $env:PERF_CPU='4'; $env:PERF_INTERACT='1'; $env:PERF_PAGES='/review'; npx playwright test e2e/zz-perf.spec.ts
```

Expected: Lưu số liệu gốc (JS raw/gzip, số chunk, long tasks, worst scroll frame, INP) để đối chiếu ở Task 7.

---

## Task 1: Chuẩn Hóa Hệ Màu, Sửa 40 Token Vỡ & Đồng Bộ UI Primitives Trùng Lặp (Design System Sync)

**Files:**

- Modify: `apps/web/src/app/globals.css`
- Modify: `apps/web/src/lib/xlsx.ts` (đổi màu hex tím cũ `#5F1A9B` → Cobalt `#2563EB`)
- Modify: `docs/05-ui-tokens.md` (cập nhật bảng màu Cobalt / Graphite Glass khớp `globals.css`)
- Create: `apps/web/src/components/ui/card.tsx` (`Card` chuẩn 2 biến thể `glass` / `flat` + padding/radius chuẩn `rounded-xl`)
- Create: `apps/web/src/components/ui/badge.tsx` (`Badge` thống nhất toàn bộ 35+ status pill / role badge)
- Create: `apps/web/src/components/ui/progress-bar.tsx` (`ProgressBar` GPU `scaleX()` thống nhất toàn bộ 14 thanh tiến độ)
- Create: `apps/web/src/components/common/stat-tile.tsx` (`StatTile` thống nhất 8 kiểu thẻ KPI ở Admin/Teacher/Student/Report)
- Create: `apps/web/src/components/common/search-input.tsx` (`SearchInput` debounced thống nhất 7 ô tìm kiếm)
- Modify: toàn bộ 15 file chứa 40 class Tailwind v4 vỡ (`data-table.tsx`, `admin-classes.tsx`, `admin-hidden-sets.tsx`, `admin-users.tsx`, `user-activity-dialog.tsx`, `move-to-folder-dialog.tsx`, `set-progress.tsx`, `study-shell.tsx`, `unsupported-speech-dialog.tsx`, `import-preview.tsx`, `card-image-field.tsx`, `cloze-mode.tsx`, `speak-mode.tsx`, `write-mode.tsx`, `due-sets.tsx`, `image-search-dialog.tsx`, `weekly-report.tsx`, `test-mode.tsx`)
- Modify: 9 file đè `shadow-*` lên `.glass-surface`/`.glass-overlay` (`page-header.tsx`, `list-panel.tsx`, `set-card-shell.tsx`, `admin-overview.tsx`, `teacher-overview.tsx`, `stats-overview.tsx`, `mcq-mode.tsx`, `speak-mode.tsx`, `typed-answer.tsx`)
- Modify: các file trùng lặp Avatar (`UserAvatar`), Tab (`class-leaderboard.tsx`, `range-switch.tsx`), Study Image frame, Dialog chrome (`8 raw Dialog`), Account cards (`rounded-lg` → `rounded-xl` + đồng bộ surface), `hard-words.tsx:97` (`CircleAlert` → `CircleCheck`), `notification-bell.tsx:70,230`, `word-rain-mode.tsx:249` & `landing-page.tsx:378` (fix tương phản `text-highlight` ở light mode).

**Interfaces:**

- Produces:
  - `Card({ variant?: 'glass' | 'flat', padding?: 'sm' | 'md' | 'lg', className, ... })`
  - `Badge({ tone?: 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'highlight', shape?: 'pill' | 'tag', className, ... })`
  - `ProgressBar({ value, max, tone?, size?: 'xs' | 'sm' | 'md', label?, role?: 'progressbar' | 'meter', ... })` — luôn dùng `transform: scaleX()` (composite-only)
  - `StatTile({ label, value, hint?, icon?, tone?, href?, ... })`
  - `SearchInput({ value, onChange, onDebouncedChange?, debounceMs?, placeholder, label, ... })`

- [ ] **Step 1: Hoàn thiện semantic tokens trong `globals.css` & sửa màu cũ trong `lib/xlsx.ts`**

- Trong `globals.css`:
  - Bổ sung các token còn thiếu có nhu cầu thật: `--surface-elevated` (hoặc ánh xạ nhất quán sang `--surface-overlay` / `--primary-soft`), `--danger-fg` (`#ffffff` light / `#0b0e14` dark), `--success-fg` (`#ffffff` light / `#0b0e14` dark), và `--surface-solid` (nền đặc không trong suốt để sticky `DataTableHeader` và `NotificationBell` không bị chữ phía sau xuyên qua).
  - Khai báo đầy đủ trong `@theme inline` (`--color-surface-solid`, `--color-danger-fg`, `--color-success-fg`).
  - Sửa tương phản icon vàng trên nền sáng (`word-rain-mode.tsx:249`, `landing-page.tsx:378`): dùng `text-warning` ở light mode, `dark:text-highlight` ở dark mode (đạt WCAG >= 4.5:1 cả 2 theme).
- Trong `lib/xlsx.ts:29-31`: cập nhật `PRIMARY = 'FF2563EB'`, `PRIMARY_SOFT = 'FFEBF2FE'` khớp Cobalt Glass hiện tại.

- [ ] **Step 2: Dọn sạch toàn bộ 40 class Tailwind v4 bị vô hiệu & 9 chỗ `shadow-*` phá kính**

- Thay toàn bộ 26 color classes vỡ (`bg-surface-elevated*`, `bg-muted/20`, `bg-accent/20 text-accent`, `text-white`/`hover:bg-white`) và 12 text-size classes vỡ (`text-xs`, `text-base`, `text-xl`, `text-2xl`, `text-3xl`, `text-5xl`, `text-6xl`) bằng đúng token của `@theme inline` (`text-tiny`, `text-body`, `text-h3`, `text-h2`, `text-h1`, `text-card`, `text-display`, `text-on-scrim`, `bg-primary-soft text-primary`, `bg-surface-solid`, `bg-border/30`).
- Gỡ toàn bộ `shadow-xs`/`shadow-sm`/`shadow-lg`/`hover:shadow-md` đang đè lên `.glass-surface` và `.glass-overlay` tại 10 vị trí; thay hiệu ứng hover thẻ bằng đổi viền `hover:border-primary/45` + `transition-colors duration-fast` (giữ trọn viền sáng khúc xạ của Liquid Glass!).
- Sửa `data-table.tsx:56`: `bg-surface` → `bg-surface-solid` cho `sticky top-0` để dòng bảng không xuyên mờ qua tiêu đề cột khi cuộn.
- Sửa `hard-words.tsx:97`: `CircleAlert` → `CircleCheck`.

- [ ] **Step 3: Tạo 5 UI primitives dùng chung (`Card`, `Badge`, `ProgressBar`, `StatTile`, `SearchInput`) và đồng bộ các component trùng lặp**

- Tạo 5 component chuẩn token (mỗi file ≤ 150 dòng, kèm unit test ngắn).
- Đồng bộ:
  - 3 bản copy `Tile` + `Panel` (`admin-overview.tsx`, `teacher-overview.tsx`, `stats-overview.tsx`) và các tile ở `admin-classes.tsx`, `weekly-report.tsx`, `set-progress.tsx`, `user-activity-dialog.tsx` về chung `<StatTile />` & `<Card variant="glass" />`.
  - 14 thanh tiến độ về chung `<ProgressBar />` (tự động đạt GPU `scaleX()` & chuẩn ARIA!).
  - 35+ status/role pills về chung `<Badge />` (thống nhất `rounded-full` cho status pill, `rounded-sm` chỉ cho keyboard/compact tags).
  - 8 vòng avatar chữ cái tự viết về chung `<UserAvatar />`.
  - 7 ô tìm kiếm về chung `<SearchInput />` (kể cả ô tìm ảnh trong `ImageSearchDialog`).
  - Đồng bộ toàn bộ 7 thẻ trên `/account`, `/sets/import`, `match-mode.tsx:120`, và `overview-charts.tsx` sang `rounded-xl` + `.glass-surface` (loại bỏ cảm giác nửa kính nửa phẳng lệch tông!).
  - Đồng bộ `class-leaderboard.tsx:59` và `range-switch.tsx:27` sang `GlassTabGroup` + `GlassTabIndicator`.
  - Đồng bộ `PageHeader` dùng token `text-h1` (thay arbitrary `text-[1.65rem] sm:text-[1.85rem]`), gom header tự viết của `class-detail.tsx` & `set-detail.tsx`, và chuẩn hóa header/close/padding của 8 raw `<Dialog>` (`DialogHeader` helper).
  - Gom 3 khung ảnh học (`cloze-mode`, `speak-mode`, `write-mode`) thành 1 `<StudyCardImage />` chung (tự ẩn khi `group-data-[typing=true]/study:hidden`!).

- [ ] **Step 4: Xác minh 0 token vỡ, cập nhật `docs/05-ui-tokens.md`, chạy test & commit Task 1**

Run:

```powershell
npm run typecheck -w @vocab/web
npm run lint -w @vocab/web
npm run test -w @vocab/web
```

Expected: Tất cả PASS, 0 class màu/cỡ chữ ngoài `@theme inline`.

```bash
git add apps/web/src/ docs/05-ui-tokens.md
git commit -m "refactor(web): unify design tokens, fix 40 broken Tailwind v4 classes, and consolidate duplicate UI primitives"
```

---

## Task 2: Mobile-Native Platform Baseline, Safe Areas, Dialog Lifecycle & iOS Keyboard (P0)

**Files:**

- Modify: `apps/web/src/app/globals.css`
- Modify: `apps/web/src/app/layout.tsx`
- Modify: `apps/web/src/app/manifest.ts`
- Modify: `apps/web/src/lib/theme.ts`
- Modify: `apps/web/src/components/common/theme-toggle.tsx`
- Modify: `apps/web/src/components/common/top-bar.tsx`
- Modify: `apps/web/src/components/common/app-nav.tsx`
- Modify: `apps/web/src/components/common/in-app-browser-bar.tsx`
- Modify: `apps/web/src/components/ui/dialog.tsx`
- Modify: `apps/web/src/components/ui/toaster.tsx`
- Modify: `apps/web/src/components/common/form-dialog.tsx`
- Modify: `apps/web/src/components/common/image-search-dialog.tsx`
- Modify: `apps/web/src/features/study/components/study-shell.tsx`
- Modify: `apps/web/src/features/study/modes/sentence/sentence-mode.tsx`
- Modify: `apps/web/src/features/admin/components/admin-users.tsx`
- Test: `apps/web/src/components/ui/dialog.test.tsx`

- [ ] **Step 1: Viết unit test cho `Dialog` (không portal khi đóng, khôi phục focus khi đóng, safe-area sheet, max-h centered)**

- [ ] **Step 2: Chuẩn hóa CSS `mobile-native` trong `globals.css`**

  1. `html`: `-webkit-tap-highlight-color: transparent; -webkit-text-size-adjust: 100%; overflow-x: clip; overscroll-behavior-y: none;`.
  2. `touch-action: manipulation` cho đủ `button, a, label, summary, [role='button'], [role='menuitem'], [role='option'], [role='tab'], [role='radio']`.
  3. `user-select: none; -webkit-user-select: none; -webkit-touch-callout: none` chỉ trên control (`button, [role='button'], [role='tab'], .mobile-nav a`).
  4. `@media (pointer: coarse) { input, textarea, select { font-size: max(16px, 1rem); } }` chống iOS zoom (và đổi `admin-users.tsx:255` `text-small` → `text-body sm:text-small`).
  5. Siết `@media (hover: hover)` thành `@media (hover: hover) and (pointer: fine)` ở dòng 454 & 481.
  6. Thêm `body:has([data-study-frame]) { overflow: hidden; }`.

- [ ] **Step 3: Sửa `Dialog` (`dialog.tsx`) & thêm `@starting-style` cho hoạt ảnh mở/đóng mượt không tốn JS**

  - Chỉ mount portal `<dialog>` khi `open === true` (cleanup gọi `dialog.close()` khi đóng để trả focus về nút kích hoạt). Loại bỏ hoàn toàn hàng trăm `<dialog>` rỗng trong `document.body`.
  - `layout === 'sheet'` tự gắn `pb-[env(safe-area-inset-bottom)]` (fix đồng loạt cả 8 bottom sheet!).
  - `layout === 'centered'` thêm `max-h-[calc(100dvh-2rem)] overflow-y-auto`.
  - Gỡ `backdrop:backdrop-blur-sm` (tránh double-blur nặng GPU trên iOS & Android — dùng `backdrop:bg-overlay` sạch sắc nét).

- [ ] **Step 4: Safe-area 4 cạnh (`StudyFrame`, `TopBar`, `BottomNav`, `InAppBrowserBar`), iOS `visualViewport`, `Toaster` 600–767px & `theme-color` sync**

  - `StudyFrame` (`study-shell.tsx`): `data-study-frame=""`, `z-40`, `overscroll-contain`, safe-area 4 cạnh (`pt/pb/pl/pr`), và bám `visualViewport.height` trên iOS khi bàn phím ảo mở.
  - `TopBar`, `BottomNav`, `InAppBrowserBar`: thêm `safe-area-inset-left/right` (cho xoay ngang tai thỏ) và `pt-[max(0.5rem,env(safe-area-inset-top))]` + `flex-wrap` cho `InAppBrowserBar`.
  - `Toaster` (`toaster.tsx:14`): chỉnh `offset` / `mobileOffset` để tránh đè lên `BottomNav` trong dải `600px–767px` (nơi `BottomNav` vẫn hiện dưới `md:`).
  - `SentenceMode`: gắn `revealAboveKeyboard` khi focus textarea + nút submit `w-full sm:w-auto`.
  - `ImageSearchDialog` & `FormDialog`: bỏ auto-focus ô nhập trên `(pointer: coarse)` để không bật bàn phím ảo che nội dung khi vừa mở.
  - `layout.tsx` (`statusBarStyle: 'black-translucent'`), `manifest.ts` (đồng bộ màu dark), và `syncThemeColor(theme)` trong `theme.ts`.

- [ ] **Step 5: Chạy test, lint, typecheck & commit Task 2**

---

## Task 3: Responsive Toàn Diện Cho Mọi Thiết Bị (320px Phone → Tablet 768–1023px → Desktop/Ultrawide 1280px+ & 11 Chế Độ Học)

**Files:**

- Modify: `apps/web/src/app/(app)/layout.tsx`
- Modify: `apps/web/src/components/common/top-bar.tsx`
- Modify: `apps/web/src/components/common/page-container.tsx`
- Modify: `apps/web/src/components/common/app-nav.tsx`
- Modify: `apps/web/src/features/marketing/components/marketing-shell.tsx`
- Modify: `apps/web/src/app/(public)/layout.tsx`
- Modify: `apps/web/src/features/auth/components/account-menu.tsx`
- Modify: `apps/web/src/components/common/calendar.tsx`
- Modify: `apps/web/src/components/common/date-time-field.tsx`
- Modify: `apps/web/src/components/common/data-table.tsx`
- Modify: `apps/web/src/components/common/list-panel.tsx`
- Modify: `apps/web/src/app/(app)/dashboard/dashboard-screen.tsx`
- Modify: `apps/web/src/app/(app)/sets/my-sets-screen.tsx`
- Modify: `apps/web/src/features/sets/components/my-sets.tsx`
- Modify: `apps/web/src/features/sets/components/explore-filters.tsx`
- Modify: `apps/web/src/features/stats/components/stats-overview.tsx`
- Modify: `apps/web/src/features/study/components/due-sets.tsx`
- Modify: `apps/web/src/features/admin/components/admin-overview.tsx`
- Modify: `apps/web/src/features/admin/components/admin-classes.tsx`
- Modify: `apps/web/src/features/admin/components/admin-users.tsx`
- Modify: `apps/web/src/features/admin/components/user-activity-dialog.tsx`
- Modify: `apps/web/src/features/classes/components/` (`student-classes`, `my-assignment-table`, `teacher-classes`, `class-assignments`, `class-members`, `assignment-results`, `assign-dialog`)
- Modify: `apps/web/src/features/study/modes/` (`flashcard`, `match`, `mcq`, `write`, `cloze`, `speak`, `sentence`, `word-rain`)
- Modify: các trang form đơn cột kích hoạt `PageContainer width="narrow"` (`account`, `report`, `leaderboard`, `sets/new`, `sets/[id]/edit`, `sets/import`)

- [ ] **Step 1: Fix tràn ngang 320px–375px & toàn bộ 9 touch targets < 44px**

  - `MarketingShell` & `PublicLayout`: truyền `compact` cho `<Logo>` (hết tràn ở 320px–360px).
  - `Calendar` (`w-full max-w-[19.5rem]`) + `DateTimeField`: dưới `sm:` mở chọn ngày trong `<Dialog layout="sheet">`, từ `sm:` dùng popover cập nhật vị trí theo `resize`/`scroll` (hoặc CSS Anchor Positioning có fallback).
  - `AccountMenu`: hợp nhất dùng `MenuContent` từ `ui/menu.tsx` (tự có `collisionPadding={16}` & `max-h` + `overscroll-contain`).
  - Nâng đủ 9 touch targets `<44px` (`image-search-dialog.tsx:84,92,146`, `admin-users.tsx:297`, `due-sets.tsx:119`, `user-activity-dialog.tsx:262,271`, `assign-dialog.tsx:169`, `admin-overview.tsx:190`, `speak-mode.tsx:260` đổi `<span>` thành `<button>`).
  - Nới 3 lưới `grid-cols-3` bị bó chặt ở 320px (`admin-overview:208`, `admin-classes:583`, `set-progress:73`) → `grid-cols-2 sm:grid-cols-3` (hoặc `@container`).

- [ ] **Step 2: Fix vùng đệm Tablet (`640px–1023px`) & Màn hình rộng Desktop/Ultrawide (`1280px–1920px+`)**

  - **Tablet Navigation (`768px–1023px`):** Hiển thị nhãn ngắn gọn (hoặc icon + nhãn `text-tiny` + `title`) trên `AppNav` từ `md:` thay vì 5 icon trần ẩn chữ đến `lg:`.
  - **Tablet 2-column grids:** Chuyển `MotivationRow` (`dashboard-screen.tsx:23`), `StatsOverview` charts (`stats-overview.tsx:212`), `McqModeView` choices (`mcq-mode.tsx:89`), và `MySets` toolbar (`my-sets.tsx:108`) sang breakpoint `md:` hợp lý; sửa `ExploreFilters` (`explore-filters.tsx:55`) bỏ hàng lẻ 3+2 ở `sm:`.
  - **2-Tier Container Scale cho Desktop & Ultrawide:**
    - Khung workspace rộng (`TopBar`, `(app)/layout.tsx`): mở rộng nhẹ lên `max-w-[1280px]` (hoặc `xl:max-w-[1340px]`) để `/sets` có cột `FolderPanel` 240px vẫn chạm được **4 cột thẻ** (`@5xl`) và bảng Admin/Lớp học không còn phải cuộn ngang trên màn 1440px–1920px!
    - Kích hoạt `PageContainer width="narrow"` (`max-w-[760px]`) cho các trang form/cài đặt/xếp hạng đơn cột (`account`, `report`, `leaderboard`, `sets/new`, `sets/[id]/edit`, `sets/import`) để dòng chữ/form không bị kéo giãn thành 1056px.

- [ ] **Step 3: Bảng dữ liệu thích ứng Mobile/Tablet & bỏ bẫy cuộn 2 chiều**

  - `ListPanel` (`list-panel.tsx:65`): dưới `lg:`, dùng cuộn trang tự nhiên (bỏ `max-h-[calc(100dvh-280px)] overflow-y-auto` gây kẹt cuộn 2 chiều trên điện thoại/màn xoay ngang); từ `lg:`, giữ `overflow-auto overscroll-contain` chung 1 container để `DataTableHeader` `sticky top-0` bám chặt.
  - Bổ sung giao diện thẻ xếp dọc (`md:hidden`) cho 6 bảng học sinh/giáo viên dùng nhiều trên mobile (`student-classes`, `my-assignment-table`, `teacher-classes`, `class-assignments`, `class-members`, `assignment-results`) + bổ sung `overscroll-contain` cho mọi danh sách cuộn trong sheet/menu.

- [ ] **Step 4: Tinh chỉnh Responsive 11 Chế Độ Học (Phone Dọc + Phone Ngang + Tablet + Desktop)**

  - `StudyFrame`: cho phép `wide` (`max-w-[960px]`) cho `WORD_RAIN` và `MATCH` trên desktop; căn giữa thẻ hợp lý trên `md:+` (`md:justify-center` với `mt-auto md:mt-6`) để nút CTA không bị đẩy xa 400px xuống mép dưới màn hình 1080p/iPad.
  - `Flashcard`: thích ứng chiều cao khi màn xoay ngang (`max-h-[55dvh] sm:min-h-80`), gắn `z-10` cho `AudioButton`.
  - `MatchMode`: giảm padding ngang trên 320px (`p-3 sm:p-6`, `gap-2 sm:gap-3`) để nghĩa tiếng Việt không bị bóp còn 95px.
  - `McqModeView`: `grid-cols-1 md:grid-cols-2` đồng nhất với `TestModeView`.
  - `WriteMode` & `ClozeMode`: dùng `<StudyCardImage />` tự ẩn khi `data-typing="true"` để bàn phím ảo không che ô nhập.
  - `WordRainGame`: cho phép canvas hạ sàn xuống `180px` khi màn ngắn/xoay ngang/mở bàn phím (`dvh` + `visualViewport`), thu gọn HUD thành 1 dòng không che `TOP_INSET`, rút gọn nút đổi bàn phím thành icon dưới `sm:`, nới độ rộng phím `RainKeyboard` trên 320px.

- [ ] **Step 5: Chạy test, lint, typecheck & commit Task 3**

---

## Task 4: Tối Ưu Hiệu Ứng Liquid Glass & 60/120fps Trên Mọi Thiết Bị (Đẹp Mà Nhẹ GPU)

**Files:**

- Create: `apps/web/public/textures/glass-ripple-light.webp` & `glass-ripple-dark.webp` (hoặc 1 tile alpha WebP ~2 KB thay SVG fractal CPU)
- Modify: `apps/web/src/app/globals.css`
- Modify: `apps/web/src/components/common/liquid-glass-filter.tsx`
- Modify: `apps/web/src/components/common/app-nav.tsx`
- Modify: `apps/web/src/features/marketing/hooks/use-scroll-motion.ts`
- Modify: `apps/web/src/features/marketing/components/landing-page.tsx`
- Modify: `apps/web/src/features/marketing/components/journey.tsx`
- Modify: `apps/web/src/features/marketing/components/rain-scene.tsx`
- Modify: `apps/web/src/features/study/modes/test/test-mode.tsx`
- Modify: `apps/web/src/features/study/modes/word-rain/word-rain-game.tsx`
- Modify: `apps/web/src/features/study/modes/word-rain/renderer.ts`
- Modify: 9 file dùng `transition-all` & `overview-charts.tsx:55`

- [ ] **Step 1: Tối ưu Liquid Glass giữ 100% vẻ đẹp nhưng giảm tải GPU/CPU gấp nhiều lần**

  1. **Pre-bake `--glass-texture`:** Thay inline data-URI SVG `<feTurbulence>` + `<feGaussianBlur>` (CPU phải raster lại trên mọi nút) bằng ảnh tile tĩnh WebP ~2 KB → vân nước y hệt, tốc độ vẽ nhanh gấp ~10×!
  2. **`BottomNav` (`app-nav.tsx:138`):** Thay `transition-[mask-position]` trên mask SVG `2400px` (repaint mỗi frame trên iOS Safari) bằng thanh kính + nút tròn trượt hoàn toàn bằng GPU `transform: translate3d(...)` (0 repaint mỗi frame!).
  3. **`.select-styled::picker(select)` (`globals.css:581`):** Bổ sung hạ cấp cho `(pointer: coarse)` (`blur(16px)`) và `html[data-lite]` (`backdrop-filter: none`).
  4. **Giảm méo chữ & GPU spike từ `#liquid-glass`:** Chỉ gắn `<LiquidGlassFilter />` trên Desktop Chromium (`data-liquid` + `pointer: fine`) và giảm `feDisplacementMap scale` từ `42` xuống `14–18` (vẫn có khúc xạ viền nước tinh tế nhưng chữ trong menu không bị méo và GPU nhẹ hơn rõ rệt), hoặc chỉ áp lên viền/decorative overlay.
  5. **`body::before`:** Thêm `transform: translateZ(0); contain: strict;` để thúc lên 1 compositor layer tĩnh không repaint khi thanh địa chỉ Safari co giãn.
  6. **`TestModeView` sticky submit bar (`test-mode.tsx:226`):** Bỏ `backdrop-filter` trên `(pointer: coarse)` (dùng `bg-surface-solid/95 border border-border-strong`) để iOS Safari cuộn danh sách câu hỏi mượt 60/120fps.

- [ ] **Step 2: Chuyển toàn bộ animations/transitions về Composite-Only & dọn `transition-all`**

  - `@keyframes mic-pulse` (`globals.css:698`): đổi `box-shadow` → vòng `::after` animate `transform: scale()` + `opacity`.
  - `.landing-enter` trên Hero `<h1>`: không ẩn `opacity: 0` phần tử LCP lúc tải đầu; `.landing-mark`: đổi `background-size` → `::before` `scaleX()`.
  - `.glass-button*`: bỏ `box-shadow` khỏi `transition-property`.
  - Thay toàn bộ 9 chỗ `transition-all` thành thuộc tính cụ thể; đổi `overview-charts.tsx:55` `transition-[height]` → `scaleY()` + `origin-bottom`.
  - Tôn trọng `prefers-reduced-motion` trong `test-mode.tsx:73` (`scrollIntoView`) và đăng ký `change` listener trong `word-rain-game.tsx:64-71`.

- [ ] **Step 3: Landing `Journey` & `WordRainGame` 60/120fps**

  - `use-scroll-motion.ts`: gate `Journey` về `'(prefers-reduced-motion: no-preference) and (pointer: fine) and (min-width: 768px)'` (mobile nhận các section dọc sắc nét, 0 GSAP, 0 CLS, 0 cắt chữ ở 667px).
  - `journey.tsx:187`: thay `flexGrow` layout-thrashing bằng `transform` (`scaleX`/`translateX`).
  - Tạm dừng (`animation-play-state: paused`) các animation vô hạn trên landing khi cuộn ra khỏi màn hình bằng `IntersectionObserver`.
  - `WordRainGame`: dừng `rAF` khi `status !== 'playing'`, shallow-diff `setHud`, dùng `ResizeObserver` thay đọc `clientWidth`/`clientHeight` trong rAF, cache nền bầu trời + 90 sao + thành phố vào offscreen canvas, và memoize `truncateText`.

- [ ] **Step 4: Chạy test, lint, typecheck & commit Task 4**

---

## Task 5: Tinh Gọn Thư Viện Nặng & Gỡ Xung Đột Cảm Ứng (`motion`, `lenis`, `@dnd-kit`, `ContextMenu`)

_(Lưu ý: phần thay `motion` & `@dnd-kit` sẽ thực hiện theo phương án người dùng duyệt — mặc định là phương án tối ưu nhất bên dưới, giúp giảm **~240–260 KB raw (~85–90 KB gzip)** JS không cần thiết!)_

**Files:**

- Modify: `apps/web/src/components/ui/glass-tabs.tsx`
- Delete / Scope: `apps/web/src/components/common/motion-provider.tsx`, `apps/web/src/lib/motion-features.ts`, `apps/web/src/components/common/providers.tsx`
- Modify: `apps/web/src/features/marketing/components/landing-page.tsx` (bỏ `lenis`, thay `StartSection` stamp khỏi GSAP bằng CSS `animation-timeline: view()` + `IntersectionObserver`)
- Modify: `apps/web/src/features/folders/components/folder-dnd.tsx` & `apps/web/src/app/(app)/sets/my-sets-screen.tsx`
- Modify: `apps/web/src/components/common/set-card-shell.tsx`, `apps/web/src/features/sets/components/set-menu.tsx`, `apps/web/src/app/(app)/explore/explore-screen.tsx`
- Modify: `apps/web/package.json` & `apps/web/next.config.ts` & `docs/adr/0004-hoat-anh-bang-motion.md` (nếu gỡ `motion`)

- [ ] **Step 1: Thay `GlassTabIndicator` từ `motion` `domMax` (128 KB raw) → CSS/FLIP `transform` (~1.5 KB, 120fps)**

  - Viết `GlassTabGroup` + `GlassTabIndicator` bằng `useLayoutEffect` đo `getBoundingClientRect()` trong container (chỉ chạy 1 lần lúc đổi tab, không rAF loop) và trượt bằng CSS `transform: translate3d(...) scaleX(...)` theo đúng lò xo `--ease-liquid: cubic-bezier(0.22, 1.2, 0.36, 1)` (tắt tự động khi `prefers-reduced-motion`).
  - Giữ nguyên API `<GlassTabGroup>` và `<GlassTabIndicator tone radius className />` nên **không phải sửa chữ nào ở 8 nơi gọi**!
  - Gỡ `MotionProvider` khỏi `providers.tsx` và xóa dependency `motion` (hoặc nếu người dùng chọn giữ ADR 0004: cô lập `MotionProvider` khỏi root để không tải trên `/`, `/login`, `/study`).

- [ ] **Step 2: Gỡ `lenis` (21.8 KB) & tách `StartSection` khỏi GSAP**

  - Bỏ `useSmoothScroll` / `lenis` trên trang giới thiệu `/` (xóa rAF loop `gsap.ticker`, cuộn trackpad/chuột tự nhiên sắc nét hơn, giảm 21.8 KB).
  - Thay hiệu ứng đóng dấu "Đã thuộc" ở `StartSection` (`landing-page.tsx:448-468`) bằng CSS `animation-timeline: view()` + fallback `IntersectionObserver` (~15 dòng, không tải GSAP). GSAP lúc này CHỈ còn tải cho desktop `Journey`.

- [ ] **Step 3: Gỡ xung đột cảm ứng `/sets` (`@dnd-kit` + `ContextMenu`) & khử trùng `SetCardMenu`**

  - Hợp nhất `SetCardMenu` để `useSetMenu` + dialogs chỉ chạy **1 lần duy nhất** trên mỗi thẻ bộ từ (giảm một nửa số hook & mutation trên `/sets` và `/explore`).
  - Chuyển kéo-thả thẻ vào thư mục sang **desktop-only `lg:` + `(pointer: fine)`** bằng HTML5 Drag-and-Drop gốc (~40 dòng, **0 KB**, gỡ `@dnd-kit/core` 63.5 KB + xóa hoàn toàn `TouchSensor` mồ côi) — gắn trên `SetDragHandle` (hoặc thẻ chỉ khi `pointer: fine`), giữ trọn menu `⋯` trên mobile.
  - Gate `ContextMenu` (`47.4 KB`) chỉ lazy-load trên `(pointer: fine)` (hoặc bỏ hẳn dùng chung menu `⋯`) để thiết bị cảm ứng không bị cướp long-press và không tải 47 KB thừa.

- [ ] **Step 4: Chạy test, lint, typecheck, build & commit Task 5**

---

## Task 6: Core Web Vitals (LCP, INP, CLS), Ảnh Cloudinary & Tối Ưu Bộ Từ Lớn (P1)

**Files:**

- Create: `apps/web/src/lib/cloudinary.ts`
- Create: `apps/web/src/lib/intl-cache.ts`
- Modify: `apps/web/src/components/common/card-image.tsx`
- Modify: `apps/web/src/components/common/set-card-shell.tsx`
- Modify: `apps/web/src/components/common/user-avatar.tsx`
- Modify: `apps/web/src/components/common/image-search-dialog.tsx`
- Modify: `apps/web/src/features/sets/components/set-detail.tsx`
- Modify: `apps/web/src/features/sets/components/card-image-field.tsx`
- Modify: `apps/web/src/features/sets/components/cover-image-field.tsx`
- Modify: `apps/web/src/app/(app)/dashboard/dashboard-screen.tsx`
- Modify: `apps/web/src/features/sets/components/card-fields.tsx`
- Modify: `apps/web/src/app/(app)/sets/[id]/set-detail-screen.tsx`
- Modify: `apps/web/src/features/sets/components/card-list.tsx`
- Modify: `apps/web/src/features/stats/components/card-mastery.tsx`
- Modify: `apps/web/src/proxy.ts`

- [ ] **Step 1: Tối ưu đủ 7 thẻ `<img>` bằng Cloudinary `f_auto,q_auto` + `srcSet` & sửa CLS skeleton**

  - Tạo `lib/cloudinary.ts` (`optimizeImageUrl(url, width)`, `buildImageSrcSet(url, [320, 640, 960])`).
  - Áp dụng cho cả 7 vị trí (`set-card-shell`, `set-detail` với `fetchPriority="high"`, `user-avatar` `w_128`, `card-image`, `card-image-field` + `loading="lazy"`, `cover-image-field`, `image-search-dialog` + `decoding="async"`).
  - Sửa CLS: `SetCardsSkeleton` (`set-card-shell.tsx:165`) từ `h-28` → `h-36` khớp `SetCardShell`.

- [ ] **Step 2: Code-split Dashboard & lazy-mount nội dung `<details>` đang đóng**

  - `dashboard-screen.tsx`: `next/dynamic` cho `AdminOverview` và `TeacherOverview` (học sinh không tải ~900 dòng mã quản trị/giáo viên); tạo `LazyDetails` chỉ mount children & chạy query sau khi người dùng mở `<details>`.

- [ ] **Step 3: Khử nghẽn INP bộ từ lớn (`CardFields`, `CardMasteryBadge`, `Intl` cache) & đồng bộ `proxy.ts`**

  - `CardFields`: nâng `<ImageSearchDialog>` lên thành **1 instance duy nhất**, bỏ `useWatch` theo từng phím gõ ở `CardImageField` (dùng `getValues` lúc bấm mở dialog); với bộ từ > 50 thẻ, thêm phân trang/windowing trong trình soạn (hoặc cài `@tanstack/react-virtual` ~5 KB gz nếu muốn cuộn liên tục 2.000 thẻ).
  - `CardMasteryBadge`: gọi `useSetCardProgress(setId)` 1 lần ở `CardList`/`SetDetailScreen`, dựng `Map` trong `useMemo` → tra cứu `O(1)`.
  - `lib/intl-cache.ts`: cache `Intl.DateTimeFormat` / `NumberFormat` / `RelativeTimeFormat` ở cấp module cho 20+ component danh sách.
  - `proxy.ts:54-68`: bổ sung `'/admin/:path*'` và `'/report/:path*'`.

- [ ] **Step 4: Chạy test, lint, typecheck & commit Task 6**

---

## Task 7: Kiểm Chứng Tự Động Đa Thiết Bị, Đối Chiếu Trước/Sau & Checklist Máy Thật

**Files:**

- Modify: `apps/web/e2e/audit.ts`

- [ ] **Step 1: Mở rộng `e2e/audit.ts` kiểm tra 320px, 390px, 768px (tablet), 844×390 (landscape) + `input font-size >= 16px`**

- [ ] **Step 2: Đo lại `e2e/zz-perf.spec.ts` ở đúng điều kiện Task 0 (`PERF_W=390 PERF_CPU=4`) và lập bảng so sánh Trước / Sau**

- [ ] **Step 3: Chạy full CI check + Playwright đa trình duyệt/thiết bị (`Pixel 7` & `iPhone 14`)**

Run:

```powershell
npm run lint
npm run typecheck
npm run test
```

Và từ `apps/web`:

```powershell
$env:PW_ALL_BROWSERS='1'; npx playwright test --project=mobile-chrome --project=mobile-safari
```

- [ ] **Step 4: Checklist xác nhận trên điện thoại thật (`next start -H 0.0.0.0`)**

Kiểm tra trên iPhone (Safari + PWA Add to Home Screen) và Android (Chrome):

1. Chạm nút `.glass-button*` & thẻ bộ từ: phản hồi `:active` tức thì, không nháy xám, không dính hover.
2. `/sets`: cuộn & chạm giữ thẻ không bật nhầm kéo thả hay context menu; mở `⋯` mượt.
3. Màn hình học (`Flashcard`, `Write`, `Cloze`, `Sentence`, `Test`, `WordRain`) cả dọc lẫn ngang: không dính tai thỏ/home indicator, mở bàn phím ảo vẫn thấy rõ ô nhập và nút kiểm tra.
4. Các bottom sheet & chọn ngày: cách home indicator, không kéo nền phía sau.
5. Mọi ô nhập/chọn (kể cả Admin Users): Safari không tự phóng to.
6. Giao diện đồng bộ: mọi thẻ/badge/tab/tiến độ nói chung một phong cách Liquid Glass ở cả Light & Dark mode.
