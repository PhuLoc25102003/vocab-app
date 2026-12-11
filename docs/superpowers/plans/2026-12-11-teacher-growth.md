# Chuẩn bị đợt dùng thử cho giáo viên: kế hoạch làm

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Giáo viên tự bật tài khoản, thấy ai học bộ từ chia sẻ, có lịch sử 30 ngày, xuất Excel và in báo cáo lớp, nhận mail báo cáo tuần; admin có số liệu sử dụng để chốt gói sau đợt thử.

**Architecture:** Theo Controller → Service → Repository ở API, schema dùng chung ở `@vocab/shared`, web gọi qua `features/*/api.ts`. Một migration kiểu thêm (`UsageEvent`, giá trị enum mới). Excel tạo ở web bằng `lib/xlsx.ts`; PDF là trang in.

**Tech Stack:** NestJS 11 + Fastify, Prisma 7, Next.js 16, React Query, Zustand, i18next, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-11-teacher-growth-design.md` (bước A chi tiết ở `2026-12-11-teacher-self-signup-design.md`)

## Global Constraints

- Một nhánh `feat/<issue>-teacher-trial`, một commit mỗi task, một PR vào `develop`, đặt tự merge khi CI xanh.
- Migration chỉ thêm. Sửa shared thì `npm run build -w @vocab/shared`.
- Route mới cần đăng nhập; route của lớp dùng `@CheckOwnership('class')`, của bộ từ dùng `@CheckOwnership('set')`.
- Mọi chữ qua i18n `vi` và `en`; chỉ token màu trong `docs/05-ui-tokens.md`; vùng bấm 44 px; đúng ở 360 px, light, dark; đủ loading, empty, error, success.
- Không chặn học sinh; không lộ tên người học cho người không phải chủ bộ từ; không lộ mã lớp.
- Test chạy bằng Node 24, cwd ổ `C:` viết hoa.

## Review Focus

1. Chủ bộ từ tự học bộ của mình: không tính vào số người học (Task 4).
2. Người không phải chủ bộ từ gọi API đếm người học: 403 (Task 4).
3. Lớp chưa có bài hoặc chưa có học sinh: Excel và bản in vẫn ra, có dòng "Chưa có dữ liệu" (Task 6).
4. Mail giáo viên: lớp không có học sinh thì không gửi; hết hạn mức thì dừng, hôm sau gửi tiếp (Task 7).
5. `POST /usage-events` nhận loại sự kiện ngoài danh sách: 400; gọi dồn dập: bị rate limit chung (Task 8).

---

### Task 1: API tự bật tài khoản giáo viên

**Files:** `apps/api/src/modules/users/users.{repository,service,controller}.ts`; test `apps/api/test/users.integration.test.ts`; docs `docs/03-api.md`.

**Interfaces:**

- Produces: `POST /api/v1/users/me/teacher` → 200 `{ data: { user: AuthUser } }` (khớp `updateAccountResponseSchema`). `STUDENT` thành `TEACHER`; `TEACHER`, `ADMIN` giữ nguyên.
- Produces: `UsersRepository.promoteToTeacher(id): Promise<Account | null>` (`updateMany` có điều kiện `role: 'STUDENT'`, rồi đọc lại), `UsersService.becomeTeacher(userId): Promise<{ user: AuthUser }>`.

- [ ] Test thất bại: `học sinh tự bật tài khoản giáo viên và tạo lớp được ngay` (200, `role: 'TEACHER'`, sau đó `POST /classes` 201); `giáo viên và ADMIN bấm lại thì giữ nguyên vai trò`; `chưa đăng nhập trả 401`.
- [ ] Chạy `npx vitest run test/users.integration.test.ts` trong `apps/api`, thấy FAIL 404.
- [ ] Viết repository, service, route `@Post('me/teacher')` với `@HttpCode(HttpStatus.OK)`; đặt trước `@Delete('me')`.
- [ ] Chạy lại, PASS; `npx tsc --noEmit` sạch.
- [ ] Commit `feat(users): let students turn on a teacher account`.

### Task 2: Web bật tài khoản giáo viên

**Files:** `apps/web/src/features/auth/api.ts`; mới `features/auth/hooks/use-become-teacher.ts`, `features/auth/components/become-teacher.tsx` (+ test); sửa `features/classes/components/student-classes.tsx`, `features/auth/components/account-settings.tsx`, `features/marketing/components/landing-page.tsx`; locale `auth.json`, `marketing.json`.

**Interfaces:**

- Consumes: Task 1.
- Produces: `becomeTeacher(): Promise<AuthUser>`; `useBecomeTeacher()` (onSuccess: `useAuthStore.setState({ user })`, invalidate `classKeys.all`, toast); `BecomeTeacherCard()` và `BecomeTeacherButton({ autoOpen?: boolean })`, chỉ render khi `role === 'STUDENT'`; `ConfirmDialog tone="primary"`.
- Chữ vi: khung "Bạn là giáo viên?", "Tạo lớp, giao bài và xem tiến độ từng em. Miễn phí.", nút "Bật tài khoản giáo viên"; hộp "Bật tài khoản giáo viên?", "Bạn tạo được lớp và giao bài. Bạn vẫn học như cũ.", nút "Bật"; toast "Đã bật tài khoản giáo viên"; link landing "Dành cho giáo viên" tới `/classes?teacher=1`.

- [ ] Test thất bại (`become-teacher.test.tsx`): `học sinh bấm, xác nhận thì thành giáo viên` (store `role === 'TEACHER'`); `huỷ thì không gọi API`; `lỗi thì hộp vẫn mở, hiện lỗi, vai trò không đổi`; `giáo viên không thấy khung`; `autoOpen mở sẵn hộp cho học sinh`; `autoOpen không mở gì khi đã là giáo viên`. Thêm vào `landing-page.test.tsx`: link có `href="/classes?teacher=1"`; `account-settings.test.tsx`: học sinh thấy nút, giáo viên không.
- [ ] Chạy các test, FAIL.
- [ ] Viết code; `StudentClasses` đọc `?teacher=1` bằng `useSearchParams` để truyền `autoOpen`.
- [ ] Chạy lại, PASS.
- [ ] Commit `feat(web): let students turn on a teacher account`.

### Task 3: Ba bước bắt đầu và thông báo thử nghiệm

**Files:** `apps/web/src/features/classes/components/teacher-overview.tsx` (+ test); `features/marketing/components/landing-page.tsx`; locale `classes.json`, `marketing.json`.

**Interfaces:**

- Produces: `GettingStarted({ classCount, studentCount, hasAssignment, onCreate, onAssign })` thay `EmptyClasses`. Bước 1 xong khi `classCount > 0`, bước 2 khi `openAssignmentCount > 0`, bước 3 khi `studentCount > 0`; xong cả ba thì ẩn. Bước xong có icon `Check` và chữ ẩn `overview.stepDone`.
- Produces: `TrialNotice()` (một dòng, `bg-primary-soft`), đặt ở đầu Tổng quan giáo viên và dưới hero landing. Chữ vi: "Đang thử nghiệm: miễn phí toàn bộ. Sau đó vẫn có gói miễn phí, người dùng sớm được ưu đãi."

- [ ] Test thất bại: `giáo viên mới thấy ba bước, chưa bước nào xong`; `có lớp nhưng chưa có học sinh: bước 1 có dấu tích`; `đủ cả ba thì không còn khung bắt đầu`; `Tổng quan hiện thông báo thử nghiệm`.
- [ ] Chạy, FAIL. Viết code. Chạy lại cùng `src/app/(app)/dashboard`, PASS.
- [ ] Commit `feat(web): add getting started steps and the trial notice`.

### Task 4: Đếm người học bộ từ chia sẻ và cầu nối sang lớp

**Files:** shared `packages/shared/src/schemas/set.ts` (hoặc file schema bộ từ hiện có); API `apps/api/src/modules/sets/set-learners.{repository,service}.ts` (mới), `sets.controller.ts`, `sets.module.ts`; test `apps/api/test/set-learners.integration.test.ts`; web `features/sets/api.ts`, mới `features/sets/components/set-learners.tsx` (+ test), mới `features/sets/components/teacher-class-invite.tsx` (+ test), sửa trang chi tiết bộ từ `app/(app)/sets/[id]` và trang học của bộ từ; docs `03-api.md`.

**Interfaces:**

- Produces: `setLearnersSchema = { learners30d: int, active7d: int, inMyClasses: int, notInMyClasses: int }`; `GET /api/v1/sets/:id/learners`, `@CheckOwnership('set')`. Đếm `distinct userId` của `StudySession` trên bộ từ trong 30 ngày, bỏ chủ bộ từ; `inMyClasses` là người đang là thành viên (`deletedAt: null`) của lớp do chủ bộ từ dạy.
- Produces: `setTeacherInviteSchema = { teacherName: string } | null` qua `GET /api/v1/sets/:id/teacher-invite`: trả tên chủ bộ từ khi chủ là `TEACHER`/`ADMIN` có ít nhất 1 lớp và người xem chưa ở lớp nào của họ; ngược lại `null`. Không trả mã lớp.
- Web: `SetLearners` hiện cho chủ bộ từ khi bộ `PUBLIC` hoặc `CLASS`: "Người đã học (30 ngày): {{n}}, {{m}} người chưa ở lớp nào của bạn" và nút "Tạo lớp để xem từng em" (học sinh thì là `BecomeTeacherButton` từ Task 2, giáo viên thì link `/classes`). `TeacherClassInvite` ở trang học: "{{teacherName}} có lớp trên app. Xin mã lớp để thầy cô thấy tiến độ của bạn." kèm link `/classes`, nút đóng nhớ theo bộ từ trong `localStorage`.

- [ ] Test API thất bại: `đếm người học trong 30 ngày, bỏ chủ bộ từ và người học cũ hơn 30 ngày`; `tách người trong lớp và ngoài lớp`; `người không phải chủ bộ từ bị 403`; `teacher-invite trả tên khi chủ có lớp và người xem chưa vào lớp`; `trả null khi đã là thành viên hoặc chủ không có lớp`; response không chứa `code`.
- [ ] Chạy, FAIL. Viết repository, service, route. Chạy lại, PASS.
- [ ] Test web thất bại: `SetLearners` đủ loading, lỗi, số 0, có số; `TeacherClassInvite` hiện khi có tên, ẩn khi `null`, đóng thì không hiện lại.
- [ ] Viết web. Chạy lại, PASS.
- [ ] Commit `feat(sets): show set learners and invite students to the teacher's class`.

### Task 5: Hồ sơ học sinh theo 7 hoặc 30 ngày

**Files:** shared `class.ts` (`MEMBER_INSIGHT_LIMITS.days` thành `MEMBER_INSIGHT_RANGES = [7, 30]`, giữ `days: 7` làm mặc định); API `class-results.service.ts` (`insightSince(now, days)`, `buildMemberInsights`), `classes.controller.ts` (query `days`); web `member-insights.tsx`, `member-results.tsx`, `api.ts` (`classKeys.memberInsights(id, userId, days)`); tests `member-insights.test.ts`, `class-results.integration.test.ts`, `member-results.test.tsx`.

**Interfaces:**

- Produces: `GET /classes/:id/members/:userId/insights?days=7|30` (mặc định 7, giá trị khác trả 400). `activity.days` có đúng `days` phần tử.
- Web: nút chọn "7 ngày" / "30 ngày" (`role="radiogroup"`); 30 ngày vẽ 30 cột mảnh, nhãn chỉ ở đầu tuần.

- [ ] Test thất bại: `buildMemberInsights với 30 ngày trả 30 ngày, cũ nhất trước`; `days=14 trả 400`; web `chọn 30 ngày thì gọi API với days=30`.
- [ ] Chạy, FAIL. Viết. Chạy lại, PASS.
- [ ] Commit `feat(web): show 7 or 30 days in the student profile`.

### Task 6: Báo cáo lớp: Excel và bản in

**Files:** shared `class.ts` (`classReportSchema`); API mới `class-report.{repository,service}.ts`, `classes.controller.ts`, `classes.module.ts`; test `apps/api/test/class-report.integration.test.ts`; web mới `features/classes/report-xlsx.ts` (+ test), mới `features/classes/components/class-report-print.tsx` (+ test), route mới `app/(app)/classes/[id]/report/page.tsx` (chỉ gọi component), nút trong `class-progress.tsx`; docs `03-api.md`.

**Interfaces:**

- Produces: `GET /api/v1/classes/:id/report?days=7|30`, `@CheckOwnership('class')` → `{ data: { className, teacherName, from, to, assignments: [{ id, setTitle, dueAt }], students: [{ userId, displayName, joinedAt, submitted, late, missed, pending, averageScore: number | null, masteredWords, activeDays, answers, minutes, lastStudiedAt }] } }`. Dùng lại `mustDo`, `progressStatus`, `cardMastery`, cách tính phút của `buildMemberInsights` (gom vào hàm dùng chung, không viết lại).
- Produces: `buildClassReportXlsx(report: ClassReport, t: TFunction): XlsxSheet[]`: sheet "Tổng hợp" (mỗi học sinh một dòng) và sheet "Bài tập" (học sinh × bài, ô là trạng thái và điểm). Tên file `bao-cao-<slug lớp>-<yyyy-mm-dd>.xlsx`.
- Produces: trang `/classes/:id/report?days=` hiện bảng tổng hợp, nút "In / Lưu PDF" gọi `window.print()`; CSS `@media print` ẩn thanh điều hướng.
- Tab Tiến độ thêm hai nút "Xuất Excel" và "Bản in"; mỗi lần bấm gửi sự kiện ở Task 8 (`EXPORT_XLSX`, `PRINT_REPORT`).

- [ ] Test API thất bại: `báo cáo đúng số nộp, trễ, bỏ lỡ theo mustDo`; `điểm trung bình chỉ tính bài nộp`; `lớp chưa có bài vẫn trả học sinh với số 0`; `người không phải giáo viên lớp bị 403`.
- [ ] Chạy, FAIL. Viết. Chạy lại, PASS.
- [ ] Test web thất bại: `buildClassReportXlsx có 2 sheet, dòng tiêu đề và đủ học sinh`; `lớp không có học sinh có dòng Chưa có dữ liệu`; `bản in hiện tên lớp, khoảng ngày, nút In`.
- [ ] Viết web. Chạy lại, PASS.
- [ ] Commit `feat(web): export class reports to Excel and print`.

### Task 7: Mail báo cáo tuần cho giáo viên

**Files:** Prisma `ReminderKind` thêm `TEACHER_WEEKLY_REPORT` (migration `add_teacher_weekly_report`); API mới `jobs/teacher-report-mail.ts`, sửa `jobs/reminders.{repository,service}.ts`; test `apps/api/test/teacher-report-mail.test.ts` và trường hợp trong test job hiện có; docs `02-database.md`, `03-api.md`.

**Interfaces:**

- Consumes: `weeklyReportWeek(now)`, `mailBudget`, cách ghi `ReminderLog` sẵn có.
- Produces: `RemindersRepository.findTeacherWeeklyTargets(weekKey, from, to)`: giáo viên còn hoạt động, không tắt mail báo cáo tuần, chưa có `ReminderLog` loại mới của tuần, có lớp còn hoạt động với ít nhất 1 học sinh; trả từng lớp: tên, số học sinh, số bài hạn trong tuần, tỉ lệ nộp, số bỏ lỡ, số em 7 ngày chưa học.
- Produces: `buildTeacherReportMail({ to, displayName, locale, weekStart, weekEnd, classes, webOrigin, unsubscribeToken }): MailMessage`, dùng `renderMailLayout`, mỗi lớp một mục, link `/classes/:id?tab=progress`.
- Gửi sau mail báo cáo tuần của người học, trong phần hạn mức còn lại; hết hạn mức thì dừng.

- [ ] Test thất bại: `mail có tên lớp, tỉ lệ nộp, số bỏ lỡ và link tab Tiến độ`; `không gửi cho giáo viên có lớp không có học sinh`; `không gửi hai lần trong một tuần`; `hết hạn mức thì dừng`.
- [ ] Tạo migration, đọc `migration.sql` (chỉ `ALTER TYPE ... ADD VALUE`), generate client.
- [ ] Viết code. Chạy lại, PASS.
- [ ] Commit `feat(jobs): send teachers a weekly class report`.

### Task 8: Số liệu sử dụng cho admin

**Files:** Prisma model `UsageEvent { id, userId (Cascade), type UsageEventType, createdAt, @@index([type, createdAt]) }`, enum `UsageEventType { BECOME_TEACHER, EXPORT_XLSX, PRINT_REPORT, SEND_REMINDER, VIEW_SET_LEARNERS }` (migration `add_usage_events`); shared `usage.ts` (`USAGE_EVENT_TYPES`, `CLIENT_USAGE_EVENT_TYPES = ['EXPORT_XLSX', 'PRINT_REPORT']`, `usageEventSchema`), `admin.ts` (`adminStatsSchema.usage`); API mới module `usage` (`usage.{controller,service,repository}.ts`), ghi sự kiện ở `UsersService.becomeTeacher`, `ClassProgressService.remind`, service đếm người học; `admin-stats.{repository,service}.ts`; web `lib/usage.ts` (`trackUsage(type)`, không chặn UI khi lỗi), `admin-overview.tsx`; tests `apps/api/test/usage.integration.test.ts`, `admin-overview.test.tsx`; docs `02-database.md`, `03-api.md`.

**Interfaces:**

- Produces: `POST /api/v1/usage-events` `{ type }`, chỉ nhận `CLIENT_USAGE_EVENT_TYPES`, trả 204.
- Produces: `adminStats.usage = { teachers, teachersWithTwoClasses, medianClassSize, events30d: Record<UsageEventType, number> }`.
- Web: trang tổng quan admin thêm khung "Giáo viên dùng thử" hiện các số trên.

- [ ] Test thất bại: `ghi EXPORT_XLSX trả 204`; `type BECOME_TEACHER từ web trả 400`; `chưa đăng nhập 401`; `thống kê đếm giáo viên có từ 2 lớp và sĩ số trung vị`; `bật giáo viên ghi một sự kiện`.
- [ ] Tạo migration, đọc `migration.sql` (chỉ tạo bảng, enum, index), generate client, build shared.
- [ ] Viết code. Chạy lại, PASS. Web test khung admin.
- [ ] Commit `feat(admin): track teacher trial usage`.

### Task 9: Hoàn tất

**Files:** `docs/07-progress.md` (mỗi task một dòng, `npm run progress`), `docs/use-cases/06-vai-tro-va-lop-hoc.md`.

- [ ] `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` (cất tạm `apps/web/e2e/zz-*`, trả lại sau).
- [ ] E2E `e2e/classes.spec.ts` và `e2e/more-flows.spec.ts`; thêm vào `classes.spec.ts` bước học sinh bật tài khoản giáo viên và tạo lớp.
- [ ] Xem trên trình duyệt ở 360 px và 1280 px: khung bật giáo viên, ba bước, số người học, hồ sơ 30 ngày, bản in.
- [ ] Skill `code-review`; commit `docs(progress): mark teacher trial preparation as done`.
- [ ] Đẩy nhánh, mở PR vào `develop` kèm `Closes #<issue>`, ghi rõ hai migration và tuỳ chọn mail; đặt tự squash merge.
