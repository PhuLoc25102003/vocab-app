import { Injectable } from '@nestjs/common';
import { BaseRepository } from '../../common/base/base.repository';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';

@Injectable()
export class SetLearnersRepository extends BaseRepository {
  constructor(prisma: PrismaService) {
    super(prisma);
  }

  /** Mỗi người học (trừ chủ bộ từ) một dòng, kèm lần học gần nhất từ `since`. */
  async findLearners(setId: string, ownerId: string, since: Date) {
    const rows = await this.prisma.studySession.groupBy({
      by: ['userId'],
      where: { setId, startedAt: { gte: since }, userId: { not: ownerId } },
      _max: { startedAt: true },
    });
    return rows.map((row) => ({ userId: row.userId, lastAt: row._max.startedAt }));
  }

  async findOwnerId(setId: string): Promise<string | null> {
    const set = await this.prisma.studySet.findFirst({
      where: { id: setId, deletedAt: null },
      select: { ownerId: true },
    });
    return set?.ownerId ?? null;
  }

  /** Những người trong `userIds` đang là học sinh một lớp chưa lưu trữ của `teacherId`. */
  async countInClassesOf(teacherId: string, userIds: string[]): Promise<number> {
    if (userIds.length === 0) return 0;
    const rows = await this.prisma.classMember.findMany({
      where: { userId: { in: userIds }, class: { teacherId, archivedAt: null } },
      distinct: ['userId'],
      select: { userId: true },
    });
    return rows.length;
  }

  /** Chủ bộ từ chia sẻ (PUBLIC, CLASS) là giáo viên có lớp đang mở; `null` nếu không phải. */
  async findInviteTeacher(setId: string, viewerId: string) {
    return this.prisma.studySet.findFirst({
      where: {
        id: setId,
        deletedAt: null,
        hiddenAt: null,
        visibility: { in: ['PUBLIC', 'CLASS'] },
        owner: {
          deletedAt: null,
          // Bộ của ADMIN là thư viện chung, ai cũng học nên không mời vào lớp riêng.
          role: 'TEACHER',
          teachingClasses: { some: { archivedAt: null } },
        },
      },
      select: {
        ownerId: true,
        owner: {
          select: {
            displayName: true,
            classJoinRequests: { where: { userId: viewerId }, select: { declinedAt: true } },
          },
        },
      },
    });
  }
}
