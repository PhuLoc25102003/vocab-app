import { z } from 'zod';

/** Sự kiện sử dụng các tính năng sẽ thu phí, đo trong đợt thử của giáo viên (issue #501). */
export const USAGE_EVENT_TYPES = [
  'BECOME_TEACHER',
  'EXPORT_XLSX',
  'PRINT_REPORT',
  'SEND_REMINDER',
  'VIEW_SET_LEARNERS',
] as const;
export type UsageEventType = (typeof USAGE_EVENT_TYPES)[number];

/** Loại web được tự gửi; các loại còn lại API tự ghi khi việc đó xảy ra. */
export const CLIENT_USAGE_EVENT_TYPES = ['EXPORT_XLSX', 'PRINT_REPORT'] as const;
export const usageEventSchema = z.object({ type: z.enum(CLIENT_USAGE_EVENT_TYPES) });
export type UsageEventInput = z.infer<typeof usageEventSchema>;
