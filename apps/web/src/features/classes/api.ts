import {
  assignmentListSchema,
  assignmentResponseSchema,
  assignmentResultListSchema,
  assignmentSentencesResponseSchema,
  assignmentSummaryResponseSchema,
  type AssignmentSentence,
  classListSchema,
  classMemberListSchema,
  classMemberResponseSchema,
  classOptionListResponseSchema,
  memberResultListSchema,
  memberInsightsResponseSchema,
  classProgressResponseSchema,
  remindersResultResponseSchema,
  type ClassProgress,
  type RemindersResult,
  type MemberInsights,
  classResponseSchema,
  joinedClassListSchema,
  joinedClassResponseSchema,
  leaderboardResponseSchema,
  type Leaderboard,
  myAssignmentDetailResponseSchema,
  myAssignmentListSchema,
  submissionResponseSchema,
  teacherOverviewResponseSchema,
  setOptionListResponseSchema,
  type Assignment,
  type AssignmentGroup,
  type AssignmentListQuery,
  type AssignmentWindow,
  type AssignmentList,
  type AssignmentResultList,
  type AssignmentSummary,
  type Class,
  type ClassList,
  type ClassOption,
  type ClassSort,
  type ClassMember,
  type ClassMemberList,
  type MemberResultList,
  type CreateAssignmentInput,
  type CreateClassInput,
  type JoinClassInput,
  type JoinedClass,
  type MyAssignmentListQuery,
  type JoinedClassList,
  type MyAssignmentDetail,
  type ProgressStatus,
  type MyAssignmentList,
  type Submission,
  type TeacherOverview,
  type SetOption,
  type UpdateClassInput,
  type ReportRange,
  classReportResponseSchema,
  type ClassReport,
} from '@vocab/shared';
import {
  classInviteResponseSchema,
  myJoinRequestListSchema,
  myJoinRequestResponseSchema,
  teacherJoinRequestListSchema,
  teacherSearchListSchema,
  type ClassInvite,
  type MyJoinRequest,
  type TeacherJoinRequestList,
  type TeacherSearchResult,
} from '@vocab/shared';
import { http } from '@/lib/http';

export const CLASSES_PAGE_SIZE = 20;
export const MEMBERS_PAGE_SIZE = 20;

export const classKeys = {
  all: ['classes'] as const,
  list: (archived: boolean, page: number, q = '', sort: ClassSort = '-createdAt') =>
    ['classes', 'list', archived, page, q, sort] as const,
  options: ['classes', 'options'] as const,
  detail: (id: string) => ['classes', 'detail', id] as const,
  members: (id: string, page: number) => ['classes', 'members', id, page] as const,
  membersQuery: (id: string, page: number, q: string, sort: string) =>
    ['classes', 'members', id, page, q, sort] as const,
  assignments: (id: string) => ['classes', 'assignments', id] as const,
  assignmentsPage: (id: string, page: number, filter: AssignmentFilter = {}) =>
    ['classes', 'assignments', id, page, filter] as const,
  mySets: ['classes', 'my-sets'] as const,
  joined: ['classes', 'joined'] as const,
  joinedPage: (page: number) => ['classes', 'joined', page] as const,
  joinedQuery: (page: number, q: string, limit: number) =>
    ['classes', 'joined', page, q, limit] as const,
  joinedOptions: ['classes', 'joined', 'options'] as const,
  invite: (code: string) => ['class-invite', code] as const,
  teachers: (q: string) => ['class-teachers', q] as const,
  joinRequests: ['classes', 'join-requests'] as const,
  teacherJoinRequests: ['classes', 'teacher-join-requests'] as const,
  member: (id: string, userId: string) => ['classes', 'member', id, userId] as const,
  progress: (id: string) => ['classes', 'progress', id] as const,
  report: (id: string, days: ReportRange) => ['classes', 'report', id, days] as const,
  memberInsights: (id: string, userId: string, days: ReportRange = 7) =>
    ['classes', 'member-insights', id, userId, days] as const,
  memberResults: (id: string, userId: string) => ['classes', 'member-results', id, userId] as const,
  myAssignments: ['classes', 'my-assignments'] as const,
  teacherOverview: ['classes', 'teacher-overview'] as const,
  myAssignmentsPage: (page: number) => ['classes', 'my-assignments', page] as const,
  myAssignmentsQuery: (page: number, filter: MyAssignmentFilter) =>
    ['classes', 'my-assignments', page, filter] as const,
  myAssignment: (assignmentId: string) => ['classes', 'my-assignment', assignmentId] as const,
  summary: (id: string, assignmentId: string) => ['classes', 'summary', id, assignmentId] as const,
  sentences: (id: string, assignmentId: string) =>
    ['classes', 'sentences', id, assignmentId] as const,
  results: (id: string, assignmentId: string, page: number, status?: string) =>
    ['classes', 'results', id, assignmentId, page, status ?? 'all'] as const,
};

const classPath = (id: string) => `/classes/${encodeURIComponent(id)}`;

export async function listClasses(
  archived: boolean,
  page: number,
  options: { q?: string; sort?: ClassSort } = {},
): Promise<ClassList> {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(CLASSES_PAGE_SIZE),
    archived: String(archived),
  });
  if (options.q) params.set('q', options.q);
  if (options.sort && options.sort !== '-createdAt') params.set('sort', options.sort);
  return classListSchema.parse(await http(`/classes?${params.toString()}`));
}

export async function createClass(dto: CreateClassInput): Promise<Class> {
  const body = await http('/classes', { method: 'POST', body: JSON.stringify(dto) });
  return classResponseSchema.parse(body).data;
}

export async function getClass(id: string): Promise<Class> {
  return classResponseSchema.parse(await http(classPath(id))).data;
}

export async function updateClass(id: string, dto: UpdateClassInput): Promise<Class> {
  const body = await http(classPath(id), { method: 'PATCH', body: JSON.stringify(dto) });
  return classResponseSchema.parse(body).data;
}

export async function regenerateJoinCode(id: string): Promise<Class> {
  const body = await http(`${classPath(id)}/join-code`, { method: 'POST' });
  return classResponseSchema.parse(body).data;
}

export async function listMembers(
  id: string,
  page: number,
  options: { q?: string; sort?: string } = {},
): Promise<ClassMemberList> {
  const params = new URLSearchParams({ page: String(page), limit: String(MEMBERS_PAGE_SIZE) });
  if (options.q) params.set('q', options.q);
  if (options.sort) params.set('sort', options.sort);
  return classMemberListSchema.parse(await http(`${classPath(id)}/members?${params.toString()}`));
}

export async function removeMember(id: string, userId: string): Promise<void> {
  await http(`${classPath(id)}/members/${encodeURIComponent(userId)}`, { method: 'DELETE' });
}

export const ASSIGNMENTS_PAGE_SIZE = 20;

export interface AssignmentFilter {
  status?: AssignmentWindow;
  q?: string;
  sort?: AssignmentListQuery['sort'];
}

/** Bài đã giao của lớp, mặc định hạn gần nhất trước (việc 5.32 thêm lọc, tìm, sắp xếp). */
export async function listAssignments(
  id: string,
  page = 1,
  filter: AssignmentFilter = {},
): Promise<AssignmentList> {
  const params = new URLSearchParams({ page: String(page), limit: String(ASSIGNMENTS_PAGE_SIZE) });
  if (filter.status) params.set('status', filter.status);
  if (filter.q) params.set('q', filter.q);
  if (filter.sort) params.set('sort', filter.sort);
  return assignmentListSchema.parse(
    await http(`${classPath(id)}/assignments?${params.toString()}`),
  );
}

export async function createAssignment(
  id: string,
  dto: CreateAssignmentInput,
): Promise<Assignment> {
  const body = await http(`${classPath(id)}/assignments`, {
    method: 'POST',
    body: JSON.stringify(dto),
  });
  return assignmentResponseSchema.parse(body).data;
}

export async function removeAssignment(id: string, assignmentId: string): Promise<void> {
  await http(`${classPath(id)}/assignments/${encodeURIComponent(assignmentId)}`, {
    method: 'DELETE',
  });
}

/** Toàn bộ lớp đang dạy (gọn, không phân trang) để chọn khi giao bài. */
export async function listClassOptions(): Promise<ClassOption[]> {
  return classOptionListResponseSchema.parse(await http('/classes/options')).data;
}

/** Toàn bộ bộ từ của giáo viên (gọn, không phân trang) để chọn khi giao bài. */
export async function listMySetsForAssigning(): Promise<SetOption[]> {
  return setOptionListResponseSchema.parse(await http('/sets/options')).data;
}

export const RESULTS_PAGE_SIZE = 50;

const assignmentPath = (id: string, assignmentId: string) =>
  `${classPath(id)}/assignments/${encodeURIComponent(assignmentId)}`;

export async function getAssignmentSummary(
  id: string,
  assignmentId: string,
): Promise<AssignmentSummary> {
  const body = await http(`${assignmentPath(id, assignmentId)}/summary`);
  return assignmentSummaryResponseSchema.parse(body).data;
}

/** Câu học sinh viết ở chế độ Đặt câu trong bài giao (issue #501). */
export async function getAssignmentSentences(
  id: string,
  assignmentId: string,
): Promise<AssignmentSentence[]> {
  const body = await http(`${assignmentPath(id, assignmentId)}/sentences`);
  return assignmentSentencesResponseSchema.parse(body).data;
}

export async function listAssignmentResults(
  id: string,
  assignmentId: string,
  page: number,
  status?: ProgressStatus,
): Promise<AssignmentResultList> {
  const params = new URLSearchParams({ page: String(page), limit: String(RESULTS_PAGE_SIZE) });
  if (status) params.set('status', status);
  return assignmentResultListSchema.parse(
    await http(`${assignmentPath(id, assignmentId)}/results?${params.toString()}`),
  );
}

/**
 * Bài cần làm và kết quả một học sinh lấy một trang 100 mục vì đang sắp xếp và tính tổng ở
 * trình duyệt; phân trang cùng API mới ở việc 5.12 và 5.15.
 */
const ONE_PAGE = new URLSearchParams({ page: '1', limit: '100' }).toString();

export async function joinClass(dto: JoinClassInput): Promise<JoinedClass> {
  const body = await http('/classes/join', { method: 'POST', body: JSON.stringify(dto) });
  return joinedClassResponseSchema.parse(body).data;
}

export const JOINED_PAGE_SIZE = 20;

export async function listJoinedClasses(
  page = 1,
  options: { q?: string; limit?: number } = {},
): Promise<JoinedClassList> {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(options.limit ?? JOINED_PAGE_SIZE),
  });
  if (options.q) params.set('q', options.q);
  return joinedClassListSchema.parse(await http(`/classes/joined?${params.toString()}`));
}

export async function listJoinedClassOptions(): Promise<ClassOption[]> {
  return classOptionListResponseSchema.parse(await http('/classes/joined/options')).data;
}

/**
 * Mọi lớp đã tham gia (gọn, không phân trang) để làm ô lọc lớp và tab Xếp hạng (`joinedClassesQuery`
 * dùng đúng khoá này nên chỉ gọi API một lần).
 */
export const joinedClassOptionsQuery = {
  queryKey: classKeys.joinedOptions,
  queryFn: listJoinedClassOptions,
};

export const MY_ASSIGNMENTS_PAGE_SIZE = 20;

/** Bài cần làm, máy chủ đã xếp: bỏ lỡ, chưa nộp theo hạn, đã nộp. */
export interface MyAssignmentFilter {
  group?: AssignmentGroup;
  classId?: string;
  q?: string;
  sort?: MyAssignmentListQuery['sort'];
}

export async function listMyAssignments(
  page = 1,
  filter: MyAssignmentFilter = {},
): Promise<MyAssignmentList> {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(MY_ASSIGNMENTS_PAGE_SIZE),
  });
  if (filter.group) params.set('group', filter.group);
  if (filter.classId) params.set('classId', filter.classId);
  if (filter.q) params.set('q', filter.q);
  if (filter.sort) params.set('sort', filter.sort);
  return myAssignmentListSchema.parse(await http(`/classes/assignments?${params.toString()}`));
}

const myAssignmentPath = (assignmentId: string) =>
  `/classes/assignments/${encodeURIComponent(assignmentId)}`;

/** Bài giao của học sinh kèm tiến độ từng chế độ và bài nộp. */
export async function getMyAssignment(assignmentId: string): Promise<MyAssignmentDetail> {
  return myAssignmentDetailResponseSchema.parse(await http(myAssignmentPath(assignmentId))).data;
}

export async function submitMyAssignment(assignmentId: string): Promise<Submission> {
  const body = await http(`${myAssignmentPath(assignmentId)}/submit`, { method: 'POST' });
  return submissionResponseSchema.parse(body).data;
}

export async function leaveClass(id: string): Promise<void> {
  await http(`${classPath(id)}/members/me`, { method: 'DELETE' });
}

export async function getMember(id: string, userId: string): Promise<ClassMember> {
  const body = await http(`${classPath(id)}/members/${encodeURIComponent(userId)}`);
  return classMemberResponseSchema.parse(body).data;
}

/** Kết quả của một học sinh qua các bài giao của lớp, một trang 100 bài. */
/** Bảng học sinh × bài gần nhất kèm lý do cần nhắc (issue #496). */
export async function getClassProgress(id: string): Promise<ClassProgress> {
  return classProgressResponseSchema.parse(await http(`${classPath(id)}/progress`)).data;
}

/** Nhắc học sinh làm bài; em vừa được nhắc trong 12 giờ hoặc đã xong bài thì bỏ qua. */
export async function sendReminders(id: string, userIds: string[]): Promise<RemindersResult> {
  const body = await http(`${classPath(id)}/reminders`, {
    method: 'POST',
    body: JSON.stringify({ userIds }),
  });
  return remindersResultResponseSchema.parse(body).data;
}

/** Hồ sơ học sinh cho giáo viên: độ thuộc từ, mức chăm chỉ, điểm gần đây, từ hay sai. */
export async function getMemberInsights(
  id: string,
  userId: string,
  days: ReportRange = 7,
): Promise<MemberInsights> {
  return memberInsightsResponseSchema.parse(
    await http(`${classPath(id)}/members/${encodeURIComponent(userId)}/insights?days=${days}`),
  ).data;
}

export async function listMemberResults(id: string, userId: string): Promise<MemberResultList> {
  return memberResultListSchema.parse(
    await http(`${classPath(id)}/members/${encodeURIComponent(userId)}/results?${ONE_PAGE}`),
  );
}

export async function getTeacherOverview(): Promise<TeacherOverview> {
  return teacherOverviewResponseSchema.parse(await http('/teacher/overview')).data;
}

/** Bảng xếp hạng XP tuần của lớp, giáo viên xem được kể cả khi đã tắt với học sinh. */
export async function getClassLeaderboard(
  id: string,
  week: 'current' | 'previous',
): Promise<Leaderboard> {
  const path = `/leaderboard/classes/${encodeURIComponent(id)}?week=${week}`;
  return leaderboardResponseSchema.parse(await http(path)).data;
}

/** Báo cáo lớp 7 hoặc 30 ngày cho giáo viên (issue #501). */
export async function getClassReport(id: string, days: ReportRange): Promise<ClassReport> {
  return classReportResponseSchema.parse(await http(`${classPath(id)}/report?days=${days}`)).data;
}

/** Tên lớp và giáo viên từ mã trong link mời, khách gọi được. */
export async function getClassInvite(code: string): Promise<ClassInvite> {
  const body = await http(`/classes/invites/${encodeURIComponent(code)}`, { skipAuth: true });
  return classInviteResponseSchema.parse(body).data;
}

export async function searchTeachers(q: string): Promise<TeacherSearchResult[]> {
  const params = new URLSearchParams({ q, page: '1', limit: '20' });
  return teacherSearchListSchema.parse(await http(`/classes/teachers?${params.toString()}`)).data;
}

export async function createJoinRequest(teacherId: string): Promise<MyJoinRequest> {
  const body = await http('/classes/join-requests', {
    method: 'POST',
    body: JSON.stringify({ teacherId }),
  });
  return myJoinRequestResponseSchema.parse(body).data;
}

export async function listMyJoinRequests(): Promise<MyJoinRequest[]> {
  return myJoinRequestListSchema.parse(await http('/classes/join-requests?page=1&limit=20')).data;
}

export const myJoinRequestsQuery = {
  queryKey: classKeys.joinRequests,
  queryFn: listMyJoinRequests,
};

export async function withdrawJoinRequest(id: string): Promise<void> {
  await http(`/classes/join-requests/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export async function listTeacherJoinRequests(): Promise<TeacherJoinRequestList> {
  const body = await http('/teacher/join-requests?page=1&limit=50');
  return teacherJoinRequestListSchema.parse(body);
}

export async function acceptJoinRequest(id: string, classId: string): Promise<void> {
  await http(`/teacher/join-requests/${encodeURIComponent(id)}/accept`, {
    method: 'POST',
    body: JSON.stringify({ classId }),
  });
}

export async function declineJoinRequest(id: string): Promise<void> {
  await http(`/teacher/join-requests/${encodeURIComponent(id)}/decline`, { method: 'POST' });
}
