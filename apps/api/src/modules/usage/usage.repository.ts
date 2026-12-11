import { Injectable } from '@nestjs/common';
import type { UsageEventType } from '@vocab/shared';
import { BaseRepository } from '../../common/base/base.repository';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';

@Injectable()
export class UsageRepository extends BaseRepository {
  constructor(prisma: PrismaService) {
    super(prisma);
  }

  async record(userId: string, type: UsageEventType): Promise<void> {
    await this.prisma.usageEvent.create({ data: { userId, type }, select: { id: true } });
  }
}
