import { z } from 'zod';
import { JOIN_CODE_ALPHABET, JOIN_CODE_LENGTH } from './class';
import { paginationMetaSchema, paginationSchema } from './pagination';

/** Số yêu cầu đang chờ tối đa của một học sinh, để không ai rải yêu cầu khắp nơi. */
export const JOIN_REQUEST_MAX_PENDING = 5;
/** Bị từ chối thì sau chừng này ngày mới xin lại được giáo viên đó. */
export const JOIN_REQUEST_RETRY_DAYS = 7;
export const TEACHER_SEARCH_MIN_LENGTH = 2;

/** Trang mở từ link mời. Link chứa mã lớp nên đổi mã lớp là link cũ hết hiệu lực. */
export const joinPath = (joinCode: string) => `/join/${joinCode}`;

const JOIN_LINK = new RegExp(
  `/join/([${JOIN_CODE_ALPHABET}]{${JOIN_CODE_LENGTH}})(?![A-Z0-9])`,
  'i',
);

/** Học sinh hay dán cả link mời vào ô mã lớp: lấy mã trong link, không phải link thì giữ nguyên. */
export function readJoinCode(value: string): string {
  return JOIN_LINK.exec(value)?.[1]?.toUpperCase() ?? value;
}

/** Xem trước lớp từ mã trong link mời. */
export const classInviteSchema = z.object({ className: z.string(), teacherName: z.string() });
export type ClassInvite = z.infer<typeof classInviteSchema>;
export const classInviteResponseSchema = z.object({ data: classInviteSchema });

export const joinRequestStatusSchema = z.enum(['pending', 'declined']);
export type JoinRequestStatus = z.infer<typeof joinRequestStatusSchema>;

export const createJoinRequestSchema = z.object({ teacherId: z.string().min(1).max(64) });
export type CreateJoinRequestInput = z.infer<typeof createJoinRequestSchema>;

/** Yêu cầu học sinh đã gửi. */
export const myJoinRequestSchema = z.object({
  id: z.string(),
  teacherId: z.string(),
  teacherName: z.string(),
  status: joinRequestStatusSchema,
  createdAt: z.string(),
});
export type MyJoinRequest = z.infer<typeof myJoinRequestSchema>;
export const myJoinRequestResponseSchema = z.object({ data: myJoinRequestSchema });
export const myJoinRequestListSchema = z.object({
  data: z.array(myJoinRequestSchema),
  meta: paginationMetaSchema,
});

/** Yêu cầu giáo viên nhận được, chỉ có tên hiển thị, không có email. */
export const teacherJoinRequestSchema = z.object({
  id: z.string(),
  studentName: z.string(),
  createdAt: z.string(),
});
export type TeacherJoinRequest = z.infer<typeof teacherJoinRequestSchema>;
export const teacherJoinRequestListSchema = z.object({
  data: z.array(teacherJoinRequestSchema),
  meta: paginationMetaSchema,
});
export type TeacherJoinRequestList = z.infer<typeof teacherJoinRequestListSchema>;

export const acceptJoinRequestSchema = z.object({ classId: z.string().min(1).max(64) });
export type AcceptJoinRequestInput = z.infer<typeof acceptJoinRequestSchema>;

export const teacherSearchQuerySchema = paginationSchema.extend({
  q: z.string().trim().min(TEACHER_SEARCH_MIN_LENGTH).max(100),
});
export type TeacherSearchQuery = z.infer<typeof teacherSearchQuerySchema>;

/** Giáo viên tìm thấy: chỉ những gì trang Khám phá đã công khai. */
export const teacherSearchResultSchema = z.object({
  id: z.string(),
  displayName: z.string(),
  publicSetCount: z.number().int(),
});
export type TeacherSearchResult = z.infer<typeof teacherSearchResultSchema>;
export const teacherSearchListSchema = z.object({
  data: z.array(teacherSearchResultSchema),
  meta: paginationMetaSchema,
});
