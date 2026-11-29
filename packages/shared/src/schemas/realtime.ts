import { z } from 'zod';

/** Đường dẫn WebSocket realtime (không nằm dưới tiền tố `/api/v1`). */
export const REALTIME_WS_PATH = '/ws';

/** Tin đầu tiên client gửi sau khi mở kết nối: access token như header `Authorization`. */
export const realtimeAuthMessageSchema = z.object({
  type: z.literal('auth'),
  token: z.string().min(1).max(4096),
});
export type RealtimeAuthMessage = z.infer<typeof realtimeAuthMessageSchema>;

/** Gửi ADMIN mỗi khi một người dùng chuyển online hoặc offline. */
export const presenceEventSchema = z.object({
  type: z.literal('presence'),
  userId: z.string(),
  online: z.boolean(),
  lastActiveAt: z.string().nullable(),
});
export type PresenceEvent = z.infer<typeof presenceEventSchema>;

/** Gửi người nhận ngay khi có thông báo mới, để chuông tải lại số chưa đọc. */
export const notificationEventSchema = z.object({ type: z.literal('notification') });
export type NotificationEvent = z.infer<typeof notificationEventSchema>;

export const realtimeEventSchema = z.discriminatedUnion('type', [
  presenceEventSchema,
  notificationEventSchema,
]);
export type RealtimeEvent = z.infer<typeof realtimeEventSchema>;
