import { Injectable, Logger } from '@nestjs/common';
import type { UsageEventType } from '@vocab/shared';
import { UsageRepository } from './usage.repository';

/** Ghi sự kiện sử dụng (issue #501). Ghi lỗi thì chỉ log, không làm hỏng việc chính. */
@Injectable()
export class UsageService {
  private readonly logger = new Logger(UsageService.name);

  constructor(private readonly usage: UsageRepository) {}

  async record(userId: string, type: UsageEventType): Promise<void> {
    try {
      await this.usage.record(userId, type);
    } catch (error) {
      this.logger.warn(`Không ghi được sự kiện ${type}: ${String(error)}`);
    }
  }
}
