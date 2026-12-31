import { z } from 'zod';
import { progressStatusSchema, reportRangeSchema } from './class';

/** Bài đưa vào báo cáo: tối đa bấy nhiêu bài có hạn (hoặc ngày giao) trong khoảng xem. */
export const CLASS_REPORT_MAX_ASSIGNMENTS = 30;

/**
 * Báo cáo lớp (issue #501): số liệu thô của từng em trong 7 hoặc 30 ngày học gần nhất. Trung vị,
 * lý do cần chú ý và câu kết luận tính bằng `summarizeClassReport` để web, Excel và mail giống nhau.
 */
export const classReportSchema = z.object({
  className: z.string(),
  teacherName: z.string(),
  days: reportRangeSchema,
  /** Ngày học đầu và cuối của khoảng (giờ Việt Nam), dạng YYYY-MM-DD. */
  from: z.string(),
  to: z.string(),
  /** Số từ trong các bộ đã giao cho lớp. */
  wordTotal: z.number().int(),
  assignments: z.array(
    z.object({ id: z.string(), setTitle: z.string(), dueAt: z.string().nullable() }),
  ),
  students: z.array(
    z.object({
      userId: z.string(),
      displayName: z.string(),
      joinedAt: z.string(),
      lastStudiedAt: z.string().nullable(),
      /** Theo thứ tự `assignments`; `status` là `null` khi em không phải làm bài đó. */
      cells: z.array(
        z.object({
          assignmentId: z.string(),
          status: progressStatusSchema.nullable(),
          score: z.number().int().nullable(),
        }),
      ),
      /** Số câu trả lời mỗi ngày, cũ trước; `null` là ngày em chưa vào lớp. */
      activity: z.array(z.number().int().nullable()),
      /** Mỗi câu trả lời tính tối đa 1 phút. */
      minutes: z.number().int(),
      masteredWords: z.number().int(),
    }),
  ),
});
export type ClassReport = z.infer<typeof classReportSchema>;
export type ClassReportStudent = ClassReport['students'][number];
export const classReportResponseSchema = z.object({ data: classReportSchema });
