# Optimization & UI/UX Handoff — 2026-12-13

> **Purpose:** Concise architectural handoff for Claude (and future contributors) summarizing all performance, mobile-native, Liquid Glass design-system, accessibility, and UX optimizations shipped on `develop` across PR `#510` (Closes `#509`), PR `#511`, and the current PR.
>
> **Important:** Read the **"Invariants & Gotchas"** section at the bottom before modifying `globals.css`, `Dialog`, `Menu`, `FormDialog`, `Combobox`, `PageHeader`, or `AssignDialog` so none of these fixes are accidentally regressed.

---

## 1. Design System & Tailwind v4 Token Unification

- **Liquid Glass (Cobalt/Graphite) tokens in `apps/web/src/app/globals.css`:**
  - Added missing semantic tokens: `--surface-solid`, `--danger-fg`, `--success-fg` (registered in `@theme` as `bg-surface-solid`, `text-danger-fg`, `text-success-fg`).
  - Fixed ~40 broken/non-existent Tailwind v4 utility classes (`bg-surface-elevated`, `bg-muted`, `bg-accent`, `text-white` on semantic surfaces, invalid `text-2xl`..`text-6xl` where `--text-*` is reset by `--text-*: initial`) and removed `shadow-*` overrides on `.glass-surface` / `.glass-overlay` (which overwrite `--glass-shadow` refraction rims).
  - Updated Excel export header color in `apps/web/src/lib/xlsx.ts` from legacy purple (`#5F1A9B`) to Cobalt primary (`#2563EB`).
  - Unified `/account`, `overview-charts`, and `match-mode` cards onto `.glass-surface rounded-xl`.
- **New shared UI primitives (prefer reusing these over ad-hoc styles):**
  - `apps/web/src/components/ui/card.tsx` (`Card`)
  - `apps/web/src/components/ui/badge.tsx` (`Badge`)
  - `apps/web/src/components/ui/progress-bar.tsx` (`ProgressBar` — GPU `scaleX`)
  - `apps/web/src/components/common/stat-tile.tsx` (`StatTile`)
- **Ghost button hover fix for dark mode (`globals.css` + `glass-tabs.tsx`):**
  - `GlassTabIndicator` renders `<span data-tab-indicator="" ... />`.
  - `.glass-button-ghost` now excludes `:not(:has(> [data-tab-indicator]))` instead of `:not([aria-current='page'], [aria-pressed='true'])`.
  - Why: `ThemeToggle` sets `aria-pressed={isDark}`; excluding `[aria-pressed='true']` globally broke hover feedback on `ThemeToggle` in dark mode.

---

## 2. Performance: GPU Budget, Animations, Bundle & Images

- **Liquid Glass GPU budget (`globals.css`, `liquid-glass-filter.tsx`):**
  - Removed CPU-heavy SVG `<feTurbulence>` (`--glass-texture`) from glass surfaces.
  - Lowered `LiquidGlassFilter` displacement `scale` from `42` → `16`.
  - Added `.glass-sticky-bar` for `TestModeView` sticky controls.
  - Migrated `mic-pulse`, progress bars, and chart bars to composite-only GPU properties (`transform: scaleX/scaleY`, `opacity`).
- **Removed 128 KB `motion/domMax` runtime (`glass-tabs.tsx`, `providers.tsx`, `docs/adr/0004-hoat-anh-bang-motion.md`):**
  - Replaced `motion` tab pill with zero-dependency GPU WAAPI FLIP (~1.5 KB) in `GlassTabIndicator`.
  - Removed `MotionProvider` from `apps/web/src/components/common/providers.tsx`.
  - Gated GSAP `Journey` scroll animations to desktop `(pointer: fine) and (min-width: 768px)`; removed `lenis` and `StartSection` GSAP import.
- **Word Rain Canvas (`word-rain-game.tsx`):**
  - Switched sizing to `ResizeObserver` + `dvh`, paused animation loop when not playing, and shallow-diffed HUD state (`lockedKey` + active target `typed`) to prevent React re-renders every frame.
- **Images, Code Splitting & Caching:**
  - Created `apps/web/src/lib/cloudinary.ts` (`cloudinaryUrl`, `cloudinarySrcSet`) and applied responsive transforms + `srcSet` across all 7 `<img>` sites (`CardImage`, `UserAvatar`, `CardImageField`, `CoverImageField`, etc.).
  - Code-split `AdminOverview` and `TeacherOverview` via `next/dynamic` + `LazyDetails` in `apps/web/src/app/(app)/dashboard/dashboard-screen.tsx`.
  - Cached `CardMastery` lookups via `WeakMap` (`card-mastery.tsx`) and `Intl` formatters in `apps/web/src/lib/intl-cache.ts`.
  - Added `/admin/:path*` and `/report/:path*` to `apps/web/src/proxy.ts`.

---

## 3. Mobile-Native, Safe Areas & Multi-Device Responsive UX

- **Mobile-native CSS baseline (`globals.css`, `layout.tsx`, `manifest.ts`):**
  - `-webkit-tap-highlight-color: transparent`, `overflow-x: clip`, `overscroll-behavior-y: none`, hover effects gated behind `@media (hover: hover) and (pointer: fine)`, `black-translucent` status bar style.
  - 4-side `env(safe-area-inset-*)` support in `StudyFrame`, `TopBar`, `BottomNav`, `Dialog` (`sheet`), and `FormDialog` footer.
  - Fixed 320px horizontal overflow (`Logo compact`, `Calendar`, `DateTimeField`, `AccountMenu`), tablet `AppNav` labels, `max-w-[1280px]` workspace container, `ListPanel` mobile scrolling, touch targets ≥ 44px, and hid study images when `data-typing="true"` in `Write`/`Cloze` + `revealAboveKeyboard` in `SentenceMode`.
- **Eliminated touch DnD & ContextMenu conflicts:**
  - Removed `TouchSensor` from `folder-dnd.tsx` (touch scrolling no longer fights drag).
  - Disabled Radix `ContextMenu` on `(pointer: coarse)` in `set-card-shell.tsx`.
- **`Dialog` (`apps/web/src/components/ui/dialog.tsx`):**
  - Lazy-portals `<dialog>` to `document.body` only when `open === true` (via `DialogPortal`), using `initialFocusRef` so parent re-renders never re-run `showModal()`/`close()`.
  - Removed double-blur on `::backdrop`, added internal scroll (`max-h-[calc(100dvh-2rem)] overflow-y-auto`) on `centered` dialogs, and bottom safe-area padding on `sheet` dialogs.
  - Handles `Escape` directly in `<dialog>`'s `onKeyDown` (bubble phase, without gating on `!event.defaultPrevented`) **plus** `onCancel`, because a closing Radix `DropdownMenu`'s `DismissableLayer` listens on `document` in the capture phase and calls `event.preventDefault()`, which otherwise suppresses Chromium's native `cancel` event when a dialog opens right after a menu click.
  - `FormDialog` & `ImageSearchDialog` skip auto-focus on `(pointer: coarse)` so the virtual keyboard does not pop up unexpectedly.
- **`FormDialog` + `Combobox` mobile footer flow (`form-dialog.tsx`, `combobox.tsx`):**
  - On mobile, tapping a `Combobox` hides `FormDialog`'s footer (`searching = true`) so it doesn't cover search results.
  - Fixed stuck-hidden footer bug: `FormDialog` now resets `searching = false` immediately on clicking `[role="option"]`, pressing `Enter`/`Escape` in a combobox, `onBlur`, or keyboard dismissal; `Combobox` also calls `inputRef.current?.blur()` on `(pointer: coarse)` right after choosing an option so the virtual keyboard drops cleanly.

---

## 4. Dropdowns, Menus, Notifications & Scroll-Lock Fixes

- **Radix `modal={false}` by default (`menu.tsx`, `context-menu.tsx`, `account-menu.tsx`):**
  - Radix defaults to `modal={true}`, which mounts `react-remove-scroll` and sets `body { overflow: hidden !important; margin-right: 15px !important; }`.
  - That caused **3 bugs at once**:
    1. Layout shifted left by ~15px on Windows pages with a scrollbar when opening Notifications or AccountMenu.
    2. `TopBar` (`sticky top-0`) lost sticky positioning and jumped off-screen when opening Notifications while scrolled down on long pages (e.g. `/account`).
    3. On mobile, `NotificationBell` (anchored to `TopBar`) got pushed off the top of the screen when scrolled.
  - Defaulting `modal = false` on `Menu`, `ContextMenu`, and `AccountMenu` eliminates all three issues while keeping outside-click dismiss, `Escape`, and keyboard navigation intact.
- **Dropdown max-height caps:**
  - `.select-styled::picker(select)` (`globals.css`): sets `max-height: min(17.5rem, 42dvh)`, `max-block-size: min(17.5rem, 42dvh)`, and `max-block-size: calc-size(stretch, min(size, 17.5rem))` to override Chromium's UA `max-block-size: stretch` on Windows.
  - `MenuContent` / `MenuSubContent` / `ContextMenuContent` / `AccountMenu`: capped to `max-h-[min(20rem, var(--radix-*-available-height), 50dvh)]` with `overflow-y-auto overscroll-contain`.
  - `NotificationBell` (`notification-bell.tsx`): overrides `MenuContent` height to `h-[min(32rem,65dvh)] max-h-[min(34rem,var(--radix-dropdown-menu-content-available-height),70dvh)]` with `side="bottom"` and explicit `collisionPadding` so Windows shows 6–7 items comfortably and mobile stays anchored below `TopBar`.

---

## 5. Global User Avatars (`avatarUrl`)

- **Shared schemas (`packages/shared/src/schemas/{set,leaderboard,class,admin}.ts`):** added `avatarUrl: z.string().nullable()`.
- **API repositories (`apps/api/src/modules/{sets,leaderboard,classes,admin}`):** return `avatarUrl ?? googleAvatarUrl` consistently for set owners, leaderboard entries, class members, and admin views.
- **Cache invalidation (`apps/api/src/modules/users/users.service.ts`):** invalidates `PublicSetCache` whenever a user updates or removes their avatar.
- **Web UI:** replaced 8 hardcoded initial-letter circles with `<UserAvatar>` across `set-cards.tsx`, `leaderboard-list.tsx`, `class-members.tsx`, `admin-users.tsx`, `user-activity-dialog.tsx`, and `admin-classes.tsx`.

---

## 6. Class Header & Teacher `AssignDialog` Redesign

- **`ClassHeader` (`class-detail.tsx`):** kept the 1-tap `JoinCodeBadge` on the info bar, removed the duplicate "Đổi mã lớp" item from the `⋯` menu (already inside `InviteDialog`).
- **`TeacherOverview` (`teacher-overview.tsx`):** moved the single "Giao bài" / "Tạo lớp" button from `PageHeader` `actions` → `primaryAction` so it renders directly on mobile instead of collapsing into a `⋮` menu.
- **`AssignDialog` (`assign-dialog.tsx`, `form-dialog.tsx`, `date-time-field.tsx`, `locales/{vi,en}/classes.json`):**
  - 6 one-tap teacher presets: **Học bài mới**, **Đủ 4 kỹ năng** (`FLASHCARD → DICTATION → SPEAK → CLOZE → WRITE`), **Ôn nhanh**, **Nghe & Nói**, **Kiểm tra**, **Giải trí** (auto-filters modes that need more cards).
  - Compact step-flow chips supporting HTML5 drag-and-drop on desktop + arrow reorder buttons & real `<input type="checkbox">` for a11y and E2E selector compatibility.
  - Disabled unselected modes display inline minimum-card hints (`cần ≥ X thẻ`).
  - Live duration estimate in `FormDialog` `footerNote` (`12 thẻ · 4 chế độ · ~6 phút`).
  - Smart empty state (`hideSubmit={hasNoSets}`) with direct links to `/sets/new` and `/explore`.
  - `DateTimeField` quick-due chips now show `aria-pressed` active highlight.

---

## 7. Invariants & Gotchas for Future Changes (Claude Checklist)

1. **Never set `modal={true}` on `Menu`, `ContextMenu`, or `AccountMenu`** — it breaks `TopBar` `sticky top-0` and shifts Windows layouts left via `react-remove-scroll`.
2. **Never gate `<dialog>`'s `onKeyDown` `Escape` handler on `!event.defaultPrevented`** — a closing Radix `DropdownMenu`'s `DismissableLayer` runs `preventDefault()` in the `document` capture phase; inner widgets like `Combobox` already call `stopPropagation()`.
3. **Keep floating glass legible:** `.glass-pop` uses an 88% tint plus blur on every device; sticky bars (`.glass-bar`, `BottomNav`) stay solid on Android. Do not put `bg-*` or `backdrop-filter-none` on them.
   **Never add `shadow-*` to `.glass-surface` / `.glass-overlay`** — use the design tokens; Tailwind shadows overwrite `--glass-shadow` refraction rims.
4. **Only use tokens defined in `globals.css` `@theme`** — e.g. `bg-bg`, `bg-surface`, `bg-surface-solid`, `text-danger-fg` (not `bg-muted`, `bg-bg-subtle`, or `text-2xl`).
5. **Single primary page CTA goes in `<PageHeader primaryAction={...}>`**, not `actions={...}` (which collapses into a mobile `⋮` menu).
6. **Keep `t()` for all Vietnamese UI strings** — `npm run lint` runs `scripts/check-hardcoded-vi.mjs` and fails on hardcoded Vietnamese in `.tsx`.
7. **Keep `<input type="checkbox">` + `moveUp`/`moveDown` `aria-label` in `AssignDialog`** — unit & E2E tests (`class-assignments.test.tsx`, `e2e/assignment-flow.spec.ts`) rely on those accessible roles/names.
