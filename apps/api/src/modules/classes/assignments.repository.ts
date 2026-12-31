import { normalizeSearch } from '@vocab/shared';
import { Injectable } from '@nestjs/common';
import type { AssignmentListQuery, StudyMode } from '@vocab/shared';
import type { Prisma } from '../../generated/prisma/client';
import { BaseRepository } from '../../common/base/base.repository';
import { toSkipTake } from '../../common/base/pagination';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';
import { mustDo } from './assignment-rules';

/** Lỗi trùng khoá chính của Prisma: hai yêu cầu nộp bài đến cùng lúc. */
function isUniqueViolation(error: unknown): boolean {
  return error instanceof Object && 'code' in error && error.code === 'P2002';
}

/** Học sinh hiếm khi có quá ngần này bài; danh sách bài cần làm sắp theo trạng thái trong bộ nhớ. */
export const MEMBER_ASSIGNMENT_LIMIT = 500;

const ASSIGNMENT_SELECT = {
  id: true,
  classId: true,
  setId: true,
  mode: true,
  modes: true,
  dueAt: true,
  createdAt: true,
  set: { select: { title: true } },
} as const;

interface AssignmentRow {
  id: string;
  classId: string;
  setId: string;
  mode: StudyMode;
  modes: StudyMode[];
  dueAt: Date | null;
  createdAt: Date;
  set: { title: string };
}

function toAssignment({ set, dueAt, createdAt, ...rest }: AssignmentRow) {
  return {
    ...rest,
    setTitle: set.title,
    dueAt: dueAt?.toISOString() ?? null,
    createdAt: createdAt.toISOString(),
  };
}

@Injectable()
export class AssignmentsRepository extends BaseRepository {
  constructor(prisma: PrismaService) {
    super(prisma);
  }

  /** Bộ đã xoá mềm coi như không tồn tại. */
  findSet(setId: string) {
    return this.prisma.studySet.findFirst({
      where: { id: setId, deletedAt: null },
      select: { ownerId: true, visibility: true, cardCount: true },
    });
  }

  /** Tạo bài giao; `shareSet` đổi bộ riêng tư sang `CLASS` trong cùng transaction. */
  async create(data: {
    classId: string;
    setId: string;
    modes: StudyMode[];
    dueAt: Date | null;
    shareSet: boolean;
  }) {
    const { shareSet, modes, ...rest } = data;
    const row = await this.prisma.$transaction(async (tx) => {
      if (shareSet) {
        await tx.studySet.update({ where: { id: rest.setId }, data: { visibility: 'CLASS' } });
      }
      // `mode` giữ chế độ đầu cho code cũ đọc tới khi xoá cột (docs/02-database.md, việc 5.10).
      return tx.assignment.create({
        data: { ...rest, mode: modes[0] ?? 'FLASHCARD', modes },
        select: ASSIGNMENT_SELECT,
      });
    });
    return toAssignment(row);
  }

  /**
   * Bài đã giao của lớp (việc 5.32): lọc còn hạn hoặc đã hết hạn, tìm theo tên bộ, kèm số học
   * sinh đã nộp trên số học sinh phải làm (xem `mustDo`) và số bài từng tab sau khi tìm.
   * `member` chỉ lấy bài em đó phải làm: bỏ bài hết hạn trước khi em vào lớp mà em không nộp.
   */
  async findByClass(
    classId: string,
    query: AssignmentListQuery,
    now: Date,
    member?: { userId: string; joinedAt: Date },
  ) {
    const base: Prisma.AssignmentWhereInput = {
      classId,
      set: {
        deletedAt: null,
        ...(query.q ? { titleSearch: { contains: normalizeSearch(query.q) } } : {}),
      },
      ...(member
        ? {
            OR: [
              { dueAt: null },
              { dueAt: { gte: member.joinedAt } },
              { submissions: { some: { userId: member.userId } } },
            ],
          }
        : {}),
    };
    const open: Prisma.AssignmentWhereInput = { OR: [{ dueAt: null }, { dueAt: { gte: now } }] };
    const closed: Prisma.AssignmentWhereInput = { dueAt: { lt: now } };
    const where =
      query.status === 'all' ? base : { AND: [base, query.status === 'open' ? open : closed] };
    const find = (
      filter: Prisma.AssignmentWhereInput,
      orderBy: Prisma.AssignmentOrderByWithRelationInput[],
      range: { skip: number; take: number },
    ) =>
      this.prisma.assignment.findMany({
        where: filter,
        select: ASSIGNMENT_SELECT,
        orderBy,
        ...range,
      });
    const [total, openCount, closedCount, members] = await Promise.all([
      this.prisma.assignment.count({ where }),
      this.prisma.assignment.count({ where: { AND: [base, open] } }),
      this.prisma.assignment.count({ where: { AND: [base, closed] } }),
      this.prisma.classMember.findMany({
        where: { classId, user: { deletedAt: null } },
        select: { userId: true, joinedAt: true },
      }),
    ]);
    const { skip, take } = toSkipTake(query);
    let rows: Awaited<ReturnType<typeof find>>;
    if (query.sort === '-createdAt') {
      rows = await find(where, [{ createdAt: 'desc' }, { id: 'asc' }], { skip, take });
    } else {
      // Hạn gần nhất: bài còn hạn lên trước, rồi tới bài hết hạn, bài vừa hết hạn đứng đầu. Hai
      // nhóm xếp ngược chiều nhau nên đọc riêng rồi nối lại theo đúng trang.
      const openRows =
        query.status === 'closed'
          ? []
          : await find(
              { AND: [base, open] },
              [{ dueAt: { sort: 'asc', nulls: 'last' } }, { createdAt: 'desc' }, { id: 'asc' }],
              { skip, take },
            );
      const rest = take - openRows.length;
      const closedRows =
        query.status === 'open' || rest === 0
          ? []
          : await find(
              { AND: [base, closed] },
              [{ dueAt: 'desc' }, { createdAt: 'desc' }, { id: 'asc' }],
              {
                skip: query.status === 'closed' ? skip : Math.max(0, skip - openCount),
                take: rest,
              },
            );
      rows = [...openRows, ...closedRows];
    }
    const handedIn = rows.length
      ? await this.prisma.assignmentSubmission.findMany({
          where: {
            assignmentId: { in: rows.map(({ id }) => id) },
            userId: { in: members.map(({ userId }) => userId) },
          },
          select: { assignmentId: true, userId: true },
        })
      : [];
    const submitted = new Set(handedIn.map((item) => `${item.assignmentId}:${item.userId}`));
    return {
      items: rows.map((row) => {
        const done = (userId: string) => submitted.has(`${row.id}:${userId}`);
        const roster = members.filter(({ userId, joinedAt }) =>
          mustDo(joinedAt, row.dueAt, done(userId)),
        );
        return {
          ...toAssignment(row),
          submittedCount: roster.filter(({ userId }) => done(userId)).length,
          memberCount: roster.length,
        };
      }),
      total,
      counts: { open: openCount, closed: closedCount, all: openCount + closedCount },
    };
  }

  /** Một bài giao của lớp, `null` khi không thuộc lớp này hoặc bộ đã xoá. */
  async findInClass(classId: string, id: string) {
    const row = await this.prisma.assignment.findFirst({
      where: { id, classId, set: { deletedAt: null } },
      select: ASSIGNMENT_SELECT,
    });
    return row && toAssignment(row);
  }

  /** Trả `false` nếu bài giao không thuộc lớp này. */
  async delete(classId: string, id: string): Promise<boolean> {
    const { count } = await this.prisma.assignment.deleteMany({ where: { id, classId } });
    return count > 0;
  }

  /**
   * Bài giao của các lớp người học đã tham gia, lớp chưa lưu trữ và bộ chưa xoá, chỉ bài em phải
   * làm (`mustDo`). Kèm bài nộp và số chế độ đã học xong qua bài.
   */
  async findForMember(userId: string) {
    const where = {
      class: { archivedAt: null, members: { some: { userId } } },
      set: { deletedAt: null },
    };
    // Lấy hết (tối đa MEMBER_ASSIGNMENT_LIMIT) để sắp theo trạng thái rồi mới cắt trang ở service.
    const rows = await this.prisma.assignment.findMany({
      where,
      select: {
        ...ASSIGNMENT_SELECT,
        class: {
          select: { name: true, members: { where: { userId }, select: { joinedAt: true } } },
        },
      },
      orderBy: [{ dueAt: { sort: 'asc', nulls: 'last' } }, { createdAt: 'desc' }, { id: 'asc' }],
      take: MEMBER_ASSIGNMENT_LIMIT,
    });
    const ids = rows.map(({ id }) => id);
    const [submissions, linked] = ids.length
      ? await Promise.all([
          this.prisma.assignmentSubmission.findMany({
            where: { userId, assignmentId: { in: ids } },
            select: { assignmentId: true, submittedAt: true, late: true },
          }),
          this.prisma.studySession.findMany({
            where: { userId, assignmentId: { in: ids }, finishedAt: { not: null } },
            select: { assignmentId: true, mode: true },
          }),
        ])
      : [[], []];
    return rows.flatMap(({ class: klass, ...row }) => {
      const submission = submissions.find(({ assignmentId }) => assignmentId === row.id) ?? null;
      const joinedAt = klass.members[0]?.joinedAt;
      if (joinedAt && !mustDo(joinedAt, row.dueAt, submission !== null)) return [];
      return [
        {
          ...toAssignment(row),
          className: klass.name,
          submission,
          doneModes: new Set(
            linked.filter(({ assignmentId }) => assignmentId === row.id).map(({ mode }) => mode),
          ).size,
        },
      ];
    });
  }

  /** Bài giao của lớp người này đang ở (lớp chưa lưu trữ, bộ chưa xoá). */
  findOneForMember(id: string, userId: string) {
    return this.prisma.assignment.findFirst({
      where: {
        id,
        class: { archivedAt: null, members: { some: { userId } } },
        set: { deletedAt: null },
      },
      select: {
        id: true,
        classId: true,
        setId: true,
        mode: true,
        modes: true,
        dueAt: true,
        createdAt: true,
        set: { select: { title: true } },
        class: { select: { name: true } },
      },
    });
  }

  findFinishedSessions(assignmentId: string, userId: string) {
    return this.prisma.studySession.findMany({
      where: { assignmentId, userId, finishedAt: { not: null } },
      select: { mode: true, correct: true, total: true },
    });
  }

  findSubmission(assignmentId: string, userId: string) {
    return this.prisma.assignmentSubmission.findUnique({
      where: { assignmentId_userId: { assignmentId, userId } },
      select: { submittedAt: true, score: true, late: true },
    });
  }

  /** `null` khi đã có bài nộp (khoá chính trùng), để nộp hai lần cùng lúc không tạo hai bản. */
  async createSubmission(data: {
    assignmentId: string;
    userId: string;
    score: number | null;
    late: boolean;
    submittedAt: Date;
  }) {
    try {
      return await this.prisma.assignmentSubmission.create({
        data,
        select: { submittedAt: true, score: true, late: true },
      });
    } catch (error) {
      if (isUniqueViolation(error)) return null;
      throw error;
    }
  }
}
