import { Injectable } from '@nestjs/common';
import { BaseRepository } from '../../common/base/base.repository';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';

@Injectable()
export class AdminClassesRepository extends BaseRepository {
  constructor(prisma: PrismaService) {
    super(prisma);
  }

  async getClassesOverview() {
    const [teachers, classes, unassignedStudents] = await Promise.all([
      this.prisma.user.findMany({
        where: {
          deletedAt: null,
          OR: [{ role: 'TEACHER' }, { teachingClasses: { some: {} } }],
        },
        select: {
          id: true,
          displayName: true,
          avatarUrl: true,
          googleAvatarUrl: true,
          email: true,
          createdAt: true,
          teachingClasses: {
            include: {
              members: {
                include: {
                  user: {
                    select: {
                      id: true,
                      displayName: true,
                      avatarUrl: true,
                      googleAvatarUrl: true,
                      email: true,
                    },
                  },
                },
                orderBy: { joinedAt: 'desc' },
              },
              _count: {
                select: {
                  members: true,
                  assignments: true,
                },
              },
            },
            orderBy: { createdAt: 'desc' },
          },
        },
        orderBy: { displayName: 'asc' },
      }),
      this.prisma.class.findMany({
        include: {
          teacher: {
            select: {
              id: true,
              displayName: true,
              avatarUrl: true,
              googleAvatarUrl: true,
              email: true,
            },
          },
          members: {
            include: {
              user: {
                select: {
                  id: true,
                  displayName: true,
                  avatarUrl: true,
                  googleAvatarUrl: true,
                  email: true,
                },
              },
            },
            orderBy: { joinedAt: 'desc' },
          },
          _count: {
            select: {
              members: true,
              assignments: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.user.findMany({
        where: {
          role: 'STUDENT',
          deletedAt: null,
          classMembers: { none: {} },
        },
        select: {
          id: true,
          displayName: true,
          avatarUrl: true,
          googleAvatarUrl: true,
          email: true,
          createdAt: true,
          lockedAt: true,
          lockReason: true,
        },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const formattedTeachers = teachers.map((t) => {
      const teacherStudentIds = new Set<string>();
      for (const cls of t.teachingClasses) {
        for (const m of cls.members) {
          teacherStudentIds.add(m.userId);
        }
      }
      return {
        id: t.id,
        displayName: t.displayName,
        avatarUrl: t.avatarUrl ?? t.googleAvatarUrl,
        email: t.email,
        createdAt: t.createdAt,
        classCount: t.teachingClasses.length,
        totalStudents: teacherStudentIds.size,
        classes: t.teachingClasses.map((c) => ({
          id: c.id,
          name: c.name,
          description: c.description,
          joinCode: c.joinCode,
          archivedAt: c.archivedAt,
          createdAt: c.createdAt,
          memberCount: c._count.members,
          assignmentCount: c._count.assignments,
          members: c.members.map((m) => ({
            id: m.user.id,
            displayName: m.user.displayName,
            avatarUrl: m.user.avatarUrl ?? m.user.googleAvatarUrl,
            email: m.user.email,
            joinedAt: m.joinedAt,
          })),
        })),
      };
    });

    const formattedClasses = classes.map((c) => ({
      id: c.id,
      name: c.name,
      description: c.description,
      joinCode: c.joinCode,
      archivedAt: c.archivedAt,
      createdAt: c.createdAt,
      teacher: c.teacher
        ? {
            id: c.teacher.id,
            displayName: c.teacher.displayName,
            avatarUrl: c.teacher.avatarUrl ?? c.teacher.googleAvatarUrl,
            email: c.teacher.email,
          }
        : undefined,
      memberCount: c._count.members,
      assignmentCount: c._count.assignments,
      members: c.members.map((m) => ({
        id: m.user.id,
        displayName: m.user.displayName,
        avatarUrl: m.user.avatarUrl ?? m.user.googleAvatarUrl,
        email: m.user.email,
        joinedAt: m.joinedAt,
      })),
    }));

    const formattedUnassignedStudents = unassignedStudents.map(
      ({ avatarUrl, googleAvatarUrl, ...student }) => ({
        ...student,
        avatarUrl: avatarUrl ?? googleAvatarUrl,
      }),
    );

    const studentIdsInClasses = new Set<string>();
    for (const c of classes) {
      for (const m of c.members) {
        studentIdsInClasses.add(m.userId);
      }
    }

    return {
      teachers: formattedTeachers,
      classes: formattedClasses,
      unassignedStudents: formattedUnassignedStudents,
      totalTeachers: formattedTeachers.length,
      totalClasses: formattedClasses.length,
      totalStudentsInClasses: studentIdsInClasses.size,
      totalUnassignedStudents: unassignedStudents.length,
    };
  }

  findClass(id: string) {
    return this.prisma.class.findUnique({
      where: { id },
      select: { id: true, name: true, archivedAt: true },
    });
  }

  findUser(id: string) {
    return this.prisma.user.findFirst({
      where: { id, deletedAt: null },
      select: { id: true, displayName: true, role: true },
    });
  }

  /** Thêm thành viên; đã có thì giữ ngày tham gia cũ. `created` cho biết có bản ghi mới hay không. */
  async addMember(classId: string, userId: string) {
    const existing = await this.prisma.classMember.findUnique({
      where: { classId_userId: { classId, userId } },
      select: { joinedAt: true },
    });
    if (existing) return { joinedAt: existing.joinedAt, created: false };
    const row = await this.prisma.classMember.upsert({
      where: { classId_userId: { classId, userId } },
      create: { classId, userId },
      update: {},
      select: { joinedAt: true },
    });
    return { joinedAt: row.joinedAt, created: true };
  }
}
