import { Injectable } from '@nestjs/common';
import {
  JOIN_REQUEST_RETRY_DAYS,
  normalizeSearch,
  type Pagination,
  type TeacherSearchQuery,
} from '@vocab/shared';
import { BaseRepository } from '../../common/base/base.repository';
import { toSkipTake } from '../../common/base/pagination';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';

const DAY_MS = 86_400_000;

/** Giáo viên nhận được yêu cầu: còn hoạt động và có ít nhất một lớp đang mở. */
const TEACHER_WITH_CLASS = {
  deletedAt: null,
  role: { in: ['TEACHER' as const, 'ADMIN' as const] },
  teachingClasses: { some: { archivedAt: null } },
};

const PUBLIC_SET = { deletedAt: null, hiddenAt: null, visibility: 'PUBLIC' as const };

const MINE_SELECT = {
  id: true,
  teacherId: true,
  declinedAt: true,
  createdAt: true,
  teacher: { select: { displayName: true } },
} as const;

interface MineRow {
  id: string;
  teacherId: string;
  declinedAt: Date | null;
  createdAt: Date;
  teacher: { displayName: string };
}

function toMine({ id, teacherId, declinedAt, createdAt, teacher }: MineRow) {
  return {
    id,
    teacherId,
    teacherName: teacher.displayName,
    status: declinedAt ? ('declined' as const) : ('pending' as const),
    createdAt: createdAt.toISOString(),
  };
}

@Injectable()
export class JoinRequestsRepository extends BaseRepository {
  constructor(prisma: PrismaService) {
    super(prisma);
  }

  findInvite(joinCode: string) {
    return this.prisma.class.findFirst({
      where: { joinCode, archivedAt: null, teacher: { deletedAt: null } },
      select: { name: true, teacher: { select: { displayName: true } } },
    });
  }

  findTeacher(id: string) {
    return this.prisma.user.findFirst({
      where: { ...TEACHER_WITH_CLASS, id },
      select: { id: true },
    });
  }

  /** Chỉ tìm trong giáo viên đã có bộ từ công khai, vì tên của họ vốn đã hiện ở Khám phá. */
  async searchTeachers(viewerId: string, query: TeacherSearchQuery) {
    const where = {
      ...TEACHER_WITH_CLASS,
      id: { not: viewerId },
      displayNameSearch: { contains: normalizeSearch(query.q) },
      studySets: { some: PUBLIC_SET },
    };
    const [rows, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        select: {
          id: true,
          displayName: true,
          _count: { select: { studySets: { where: PUBLIC_SET } } },
        },
        orderBy: [{ displayName: 'asc' }, { id: 'asc' }],
        ...toSkipTake(query),
      }),
      this.prisma.user.count({ where }),
    ]);
    const items = rows.map(({ id, displayName, _count }) => ({
      id,
      displayName,
      publicSetCount: _count.studySets,
    }));
    return { items, total };
  }

  countPending(userId: string) {
    return this.prisma.classJoinRequest.count({ where: { userId, declinedAt: null } });
  }

  /** Yêu cầu bị từ chối đã quá hạn chờ thì xoá để xin lại được. */
  async clearExpired(userId: string, now: Date) {
    await this.prisma.classJoinRequest.deleteMany({
      where: {
        userId,
        declinedAt: { lt: new Date(now.getTime() - JOIN_REQUEST_RETRY_DAYS * DAY_MS) },
      },
    });
  }

  async findOwn(teacherId: string, userId: string) {
    const row = await this.prisma.classJoinRequest.findUnique({
      where: { teacherId_userId: { teacherId, userId } },
      select: MINE_SELECT,
    });
    return row ? toMine(row) : null;
  }

  async create(teacherId: string, userId: string) {
    const row = await this.prisma.classJoinRequest.upsert({
      where: { teacherId_userId: { teacherId, userId } },
      create: { teacherId, userId },
      update: {},
      select: { ...MINE_SELECT, user: { select: { displayName: true } } },
    });
    return { request: toMine(row), studentName: row.user.displayName };
  }

  /** Rút rồi gửi lại trong một ngày thì không báo giáo viên lần nữa. */
  async wasNotifiedToday(teacherId: string, studentId: string, now: Date): Promise<boolean> {
    const count = await this.prisma.notification.count({
      where: {
        userId: teacherId,
        type: 'JOIN_REQUEST',
        createdAt: { gt: new Date(now.getTime() - DAY_MS) },
        data: { path: ['studentId'], equals: studentId },
      },
    });
    return count > 0;
  }

  async findMine(userId: string, query: Pagination) {
    const where = { userId, teacher: { deletedAt: null } };
    const [rows, total] = await Promise.all([
      this.prisma.classJoinRequest.findMany({
        where,
        select: MINE_SELECT,
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        ...toSkipTake(query),
      }),
      this.prisma.classJoinRequest.count({ where }),
    ]);
    return { items: rows.map(toMine), total };
  }

  /** Chỉ rút được yêu cầu đang chờ của chính mình. */
  async withdraw(id: string, userId: string): Promise<boolean> {
    const { count } = await this.prisma.classJoinRequest.deleteMany({
      where: { id, userId, declinedAt: null },
    });
    return count > 0;
  }

  async findForTeacher(teacherId: string, query: Pagination) {
    const where = { teacherId, declinedAt: null, user: { deletedAt: null } };
    const [rows, total] = await Promise.all([
      this.prisma.classJoinRequest.findMany({
        where,
        select: { id: true, createdAt: true, user: { select: { displayName: true } } },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        ...toSkipTake(query),
      }),
      this.prisma.classJoinRequest.count({ where }),
    ]);
    const items = rows.map(({ id, createdAt, user }) => ({
      id,
      studentName: user.displayName,
      createdAt: createdAt.toISOString(),
    }));
    return { items, total };
  }

  findActiveClass(classId: string, teacherId: string) {
    return this.prisma.class.findFirst({
      where: { id: classId, teacherId, archivedAt: null },
      select: { id: true, name: true, teacher: { select: { displayName: true } } },
    });
  }

  /** Xếp em vào lớp và xoá yêu cầu cùng lúc. Trả id học sinh, `null` khi yêu cầu không còn. */
  accept(id: string, teacherId: string, classId: string): Promise<string | null> {
    return this.prisma.$transaction(async (tx) => {
      const request = await tx.classJoinRequest.findFirst({
        where: { id, teacherId, declinedAt: null, user: { deletedAt: null } },
        select: { userId: true },
      });
      if (!request) return null;
      const { count } = await tx.classJoinRequest.deleteMany({ where: { id } });
      if (count === 0) return null;
      const { userId } = request;
      await tx.classMember.upsert({
        where: { classId_userId: { classId, userId } },
        create: { classId, userId },
        update: {},
      });
      return userId;
    });
  }

  async decline(id: string, teacherId: string, now: Date): Promise<boolean> {
    const { count } = await this.prisma.classJoinRequest.updateMany({
      where: { id, teacherId, declinedAt: null },
      data: { declinedAt: now },
    });
    return count > 0;
  }
}
