import { HttpStatus, Injectable } from '@nestjs/common';
import {
  ERROR_CODES,
  type AdminRecentStudyMode,
  type AdminRecentStudySet,
  type AdminUser,
  type AdminUserQuery,
  type Role,
  normalizeSearch,
} from '@vocab/shared';
import { BaseRepository } from '../../common/base/base.repository';
import { toSkipTake } from '../../common/base/pagination';
import { AppError } from '../../common/errors/app-error';
import { UserPresenceService } from '../../common/auth/user-presence.service';
import type { Prisma } from '../../generated/prisma/client';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';

const SORTABLE_FIELDS = ['createdAt', 'email', 'displayName'] as const;
type SortableField = (typeof SORTABLE_FIELDS)[number];

const ADMIN_USER_SELECT = {
  id: true,
  email: true,
  displayName: true,
  avatarUrl: true,
  googleAvatarUrl: true,
  role: true,
  isSuperAdmin: true,
  createdAt: true,
  lockedAt: true,
  lockReason: true,
  lockedById: true,
  lastSeenAt: true,
} as const;

function toOrderBy(sort: string): Prisma.UserOrderByWithRelationInput[] {
  const direction = sort.startsWith('-') ? 'desc' : 'asc';
  const field = sort.replace(/^-/, '');
  if (!SORTABLE_FIELDS.includes(field as SortableField)) {
    throw new AppError(
      ERROR_CODES.VALIDATION_ERROR,
      'Dữ liệu không hợp lệ',
      HttpStatus.BAD_REQUEST,
      [{ path: 'sort', code: 'invalid_value', message: 'Không sắp xếp được theo trường này' }],
    );
  }
  // Thêm id để thứ tự không đổi giữa các trang khi giá trị trùng nhau.
  return [{ [field]: direction }, { id: 'asc' }];
}

type SessionWithAttempts = {
  setId: string;
  mode: string;
  startedAt: Date;
  finishedAt: Date | null;
  correct: number;
  total: number;
  set: { id: string; title: string; cardCount: number } | null;
  attempts: { cardId: string; isCorrect: boolean }[];
};

function summarizeAttempts(attempts: { cardId: string; isCorrect: boolean }[]) {
  const firstResults = new Map<string, boolean>();
  for (const { cardId, isCorrect } of attempts) {
    if (!firstResults.has(cardId)) {
      firstResults.set(cardId, isCorrect);
    }
  }
  let correct = 0;
  for (const ok of firstResults.values()) {
    if (ok) correct += 1;
  }
  return { answered: firstResults.size, correct };
}

function buildRecentSets(sessions: SessionWithAttempts[]): AdminRecentStudySet[] {
  const bySet = new Map<
    string,
    {
      title: string;
      cardCount: number;
      seenModes: Set<string>;
      modes: AdminRecentStudyMode[];
    }
  >();

  for (const s of sessions) {
    if (!s.set) continue;
    let entry = bySet.get(s.setId);
    if (!entry) {
      if (bySet.size >= 5) continue;
      entry = {
        title: s.set.title,
        cardCount: s.set.cardCount,
        seenModes: new Set(),
        modes: [],
      };
      bySet.set(s.setId, entry);
    }
    if (entry.seenModes.has(s.mode)) continue;
    entry.seenModes.add(s.mode);

    const { answered, correct } =
      s.attempts.length > 0
        ? summarizeAttempts(s.attempts)
        : { answered: s.finishedAt ? s.total : 0, correct: s.correct };

    entry.modes.push({
      mode: s.mode,
      startedAt: s.startedAt,
      finishedAt: s.finishedAt,
      answered,
      correct,
      total: s.total > 0 ? s.total : s.set.cardCount,
    });
  }

  return [...bySet.entries()].map(([setId, entry]) => {
    const latest = entry.modes[0]!;
    return {
      setId,
      title: entry.title,
      cardCount: entry.cardCount,
      mode: latest.mode,
      startedAt: latest.startedAt,
      correct: latest.correct,
      total: latest.total,
      modes: entry.modes,
    };
  });
}

@Injectable()
export class AdminUsersRepository extends BaseRepository {
  constructor(
    prisma: PrismaService,
    private readonly presence: UserPresenceService,
  ) {
    super(prisma);
  }

  async findMany(query: AdminUserQuery): Promise<[AdminUser[], number]> {
    const { q, role, status } = query;
    const onlineIds = this.presence.getOnlineUserIds();

    const where: Prisma.UserWhereInput = {
      deletedAt: null,
      ...(role ? { role } : {}),
      ...(status === 'locked'
        ? { lockedAt: { not: null } }
        : status === 'active'
          ? { lockedAt: null }
          : status === 'online'
            ? { lockedAt: null, id: { in: onlineIds } }
            : {}),
      ...(q
        ? {
            OR: [
              { email: { contains: q, mode: 'insensitive' } },
              { displayNameSearch: { contains: normalizeSearch(q) } },
            ],
          }
        : {}),
    };

    const [users, count] = await Promise.all([
      this.prisma.user.findMany({
        where,
        ...toSkipTake(query),
        orderBy: toOrderBy(query.sort),
        select: {
          ...ADMIN_USER_SELECT,
          studySessions: {
            orderBy: { startedAt: 'desc' },
            take: 50,
            select: {
              setId: true,
              mode: true,
              startedAt: true,
              finishedAt: true,
              correct: true,
              total: true,
              set: {
                select: {
                  id: true,
                  title: true,
                  cardCount: true,
                },
              },
              attempts: {
                orderBy: { createdAt: 'asc' },
                select: {
                  cardId: true,
                  isCorrect: true,
                },
              },
            },
          },
        },
      }),
      this.prisma.user.count({ where }),
    ]);

    const mappedUsers: AdminUser[] = users.map((u) => {
      const recentSets = buildRecentSets(u.studySessions);

      return {
        id: u.id,
        email: u.email,
        displayName: u.displayName,
        avatarUrl: u.avatarUrl ?? u.googleAvatarUrl,
        role: u.role,
        createdAt: u.createdAt,
        lockedAt: u.lockedAt,
        lockReason: u.lockReason,
        lockedById: u.lockedById,
        isOnline: !u.lockedAt && this.presence.isOnline(u.id),
        // Service gộp thêm `SUPER_ADMIN_EMAILS`.
        isSuperAdmin: u.isSuperAdmin,
        lastActiveAt: this.lastActiveAt(u.id, u.lastSeenAt, u.studySessions[0]?.startedAt),
        recentSets,
      };
    });

    return [mappedUsers, count];
  }

  private mapSingleUser(
    u: {
      id: string;
      email: string;
      displayName: string;
      avatarUrl: string | null;
      googleAvatarUrl: string | null;
      role: Role;
      isSuperAdmin: boolean;
      createdAt: Date;
      lockedAt: Date | null;
      lockReason: string | null;
      lockedById: string | null;
      lastSeenAt: Date | null;
    } | null,
  ): AdminUser | null {
    if (!u) return null;
    const { lastSeenAt, avatarUrl, googleAvatarUrl, ...user } = u;
    return {
      ...user,
      avatarUrl: avatarUrl ?? googleAvatarUrl,
      isOnline: !u.lockedAt && this.presence.isOnline(u.id),
      lastActiveAt: this.lastActiveAt(u.id, lastSeenAt),
      recentSets: [],
    };
  }

  /** Mốc hoạt động muộn nhất: gọi API (bộ nhớ), đóng mở web (`lastSeenAt`), bắt đầu phiên học. */
  private lastActiveAt(id: string, ...dates: (Date | null | undefined)[]): Date | null {
    const times = [this.presence.getLastActive(id), ...dates]
      .filter((d): d is Date => d instanceof Date)
      .map((d) => d.getTime());
    return times.length > 0 ? new Date(Math.max(...times)) : null;
  }

  /**
   * Khoá tài khoản, tăng `tokenVersion` để access token cũ hết hiệu lực và xoá mọi phiên refresh.
   * Trả `null` nếu không tìm thấy tài khoản.
   */
  async lock(id: string, adminId: string, reason: string): Promise<AdminUser | null> {
    const raw = await this.prisma.$transaction(async (tx) => {
      const { count } = await tx.user.updateMany({
        where: { id, deletedAt: null },
        data: {
          lockedAt: new Date(),
          lockReason: reason,
          lockedById: adminId,
          tokenVersion: { increment: 1 },
        },
      });
      if (count === 0) {
        return null;
      }
      await tx.refreshSession.deleteMany({ where: { userId: id } });
      return tx.user.findUnique({ where: { id }, select: ADMIN_USER_SELECT });
    });
    return this.mapSingleUser(raw);
  }

  /** Trả `null` nếu không tìm thấy tài khoản. */
  async unlock(id: string): Promise<AdminUser | null> {
    const { count } = await this.prisma.user.updateMany({
      where: { id, deletedAt: null },
      data: { lockedAt: null, lockReason: null, lockedById: null },
    });
    if (count === 0) return null;
    const raw = await this.prisma.user.findUnique({ where: { id }, select: ADMIN_USER_SELECT });
    return this.mapSingleUser(raw);
  }

  /** Email và cờ super admin của tài khoản còn hoạt động, `null` nếu không có. */
  async findProtection(id: string): Promise<{ email: string; isSuperAdmin: boolean } | null> {
    return this.prisma.user.findFirst({
      where: { id, deletedAt: null },
      select: { email: true, isSuperAdmin: true },
    });
  }

  /** Xoá hẳn. Dữ liệu liên quan bị xoá theo `onDelete: Cascade`. Trả `false` nếu không có. */
  async delete(id: string): Promise<boolean> {
    const { count } = await this.prisma.user.deleteMany({ where: { id } });
    return count > 0;
  }

  async setRole(id: string, role: Role): Promise<AdminUser | null> {
    const { count } = await this.prisma.user.updateMany({
      where: { id, deletedAt: null },
      data: { role },
    });
    if (count === 0) return null;
    const raw = await this.prisma.user.findUnique({ where: { id }, select: ADMIN_USER_SELECT });
    return this.mapSingleUser(raw);
  }
}
