import { HttpStatus, Injectable } from '@nestjs/common';
import {
  ERROR_CODES,
  type ClassListQuery,
  type CreateClassInput,
  type UpdateClassInput,
} from '@vocab/shared';
import { withFreshJoinCode } from '../../common/base/join-code';
import { ok, paginated } from '../../common/base/pagination';
import { AppError } from '../../common/errors/app-error';
import { ClassesRepository } from './classes.repository';

const ON_TIME_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;

interface ListStatsInput {
  assignments: { id: string; classId: string; dueAt: Date | null }[];
  members: { classId: string; userId: string; joinedAt: Date }[];
  onTime: { assignmentId: string; userId: string }[];
}

/**
 * Số bài đang mở và tỉ lệ nộp đúng hạn 30 ngày của một lớp. Mẫu số là số cặp (bài hết hạn trong
 * 30 ngày, học sinh đang trong lớp và vào lớp trước hạn); tử số là bài nộp đúng hạn của các cặp đó.
 */
export function classListStats(
  classId: string,
  { assignments, members, onTime }: ListStatsInput,
  since: Date,
  now: Date,
) {
  const own = assignments.filter((item) => item.classId === classId);
  const openAssignmentCount = own.filter(({ dueAt }) => !dueAt || dueAt > now).length;
  const roster = members.filter((item) => item.classId === classId);
  const submitted = new Set(onTime.map(({ assignmentId, userId }) => `${assignmentId}:${userId}`));
  let expected = 0;
  let done = 0;
  for (const { id, dueAt } of own) {
    if (!dueAt || dueAt < since || dueAt > now) continue;
    for (const { userId, joinedAt } of roster) {
      if (joinedAt > dueAt) continue;
      expected += 1;
      if (submitted.has(`${id}:${userId}`)) done += 1;
    }
  }
  return {
    openAssignmentCount,
    onTimeRate: expected ? Math.round((done * 100) / expected) : null,
  };
}

@Injectable()
export class ClassesService {
  constructor(private readonly classes: ClassesRepository) {}

  async listTaught(teacherId: string, query: ClassListQuery, now = new Date()) {
    const { items, total } = await this.classes.findByTeacher(teacherId, query);
    const since = new Date(now.getTime() - ON_TIME_WINDOW_MS);
    const input = await this.classes.findListStatsInput(
      items.map(({ id }) => id),
      since,
      now,
    );
    const withStats = items.map((item) => ({
      ...item,
      ...classListStats(item.id, input, since, now),
    }));
    return paginated(withStats, total, query);
  }

  async listTaughtOptions(teacherId: string) {
    return ok(await this.classes.findOptionsByTeacher(teacherId));
  }

  async get(id: string) {
    const found = await this.classes.findById(id);
    if (!found) {
      throw new AppError(ERROR_CODES.CLASS_NOT_FOUND, 'Không tìm thấy lớp', HttpStatus.NOT_FOUND);
    }
    return ok(found);
  }

  async create(teacherId: string, { name, description }: CreateClassInput) {
    const created = await withFreshJoinCode((joinCode) =>
      this.classes.create(teacherId, { name, description: description ?? null }, joinCode),
    );
    return ok(created);
  }

  async update(id: string, { name, description, archived, leaderboardEnabled }: UpdateClassInput) {
    const archivedAt = archived === undefined ? undefined : archived ? new Date() : null;
    return ok(await this.classes.update(id, { name, description, archivedAt, leaderboardEnabled }));
  }

  /** Mã cũ hết hiệu lực ngay, học sinh đã tham gia vẫn ở trong lớp. */
  async regenerateJoinCode(id: string) {
    return ok(await withFreshJoinCode((joinCode) => this.classes.update(id, { joinCode })));
  }
}
