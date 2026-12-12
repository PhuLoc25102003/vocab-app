import { HttpStatus, Injectable } from '@nestjs/common';
import { ERROR_CODES, SET_LEARNER_WINDOW_DAYS, type Role, type SetLearners } from '@vocab/shared';
import { ok } from '../../common/base/pagination';
import { AppError } from '../../common/errors/app-error';
import { UsageService } from '../usage/usage.service';
import { SetLearnersRepository } from './set-learners.repository';

const DAY_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class SetLearnersService {
  constructor(
    private readonly learners: SetLearnersRepository,
    private readonly usage: UsageService,
  ) {}

  /** Đếm người đã học bộ từ, không trả tên. Quyền chủ bộ từ do `@CheckOwnership('set')` kiểm tra. */
  async count(setId: string, viewerId: string, now = new Date()) {
    const ownerId = await this.learners.findOwnerId(setId);
    if (!ownerId) {
      throw new AppError(ERROR_CODES.SET_NOT_FOUND, 'Không tìm thấy bộ từ', HttpStatus.NOT_FOUND);
    }
    const rows = await this.learners.findLearners(
      setId,
      ownerId,
      new Date(now.getTime() - SET_LEARNER_WINDOW_DAYS * DAY_MS),
    );
    const weekAgo = now.getTime() - 7 * DAY_MS;
    const inMyClasses = await this.learners.countInClassesOf(
      ownerId,
      rows.map((row) => row.userId),
    );
    const result: SetLearners = {
      learners30d: rows.length,
      active7d: rows.filter((row) => row.lastAt && row.lastAt.getTime() >= weekAgo).length,
      inMyClasses,
      notInMyClasses: rows.length - inMyClasses,
    };
    // Chỉ đếm lần xem có người ngoài lớp: lúc đó mới hiện lời mời tạo lớp.
    if (result.notInMyClasses > 0) await this.usage.record(viewerId, 'VIEW_SET_LEARNERS');
    return ok(result);
  }

  /** Giáo viên để học sinh xin vào lớp; `null` khi không phải giáo viên có lớp hoặc đã ở lớp. */
  async invite(setId: string, viewerId: string, viewerRole: Role) {
    if (viewerRole !== 'STUDENT') return ok(null);
    const set = await this.learners.findInviteTeacher(setId, viewerId);
    if (!set || set.ownerId === viewerId) return ok(null);
    const joined = await this.learners.countInClassesOf(set.ownerId, [viewerId]);
    if (joined > 0) return ok(null);
    const request = set.owner.classJoinRequests[0];
    const requestStatus = request?.declinedAt ? 'declined' : 'pending';
    return ok({
      teacherId: set.ownerId,
      teacherName: set.owner.displayName,
      requestStatus: request ? requestStatus : null,
    });
  }
}
