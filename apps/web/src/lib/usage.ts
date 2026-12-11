import type { UsageEventInput } from '@vocab/shared';
import { http } from './http';

/**
 * Ghi một lần dùng tính năng sẽ thu phí (issue #501). Không chờ, không báo lỗi: đo lường không
 * được làm hỏng việc người dùng đang làm.
 */
export function trackUsage(type: UsageEventInput['type']): void {
  void http('/usage-events', { method: 'POST', body: JSON.stringify({ type }) }).catch(
    () => undefined,
  );
}
