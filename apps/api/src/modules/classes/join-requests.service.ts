import { HttpStatus, Injectable } from '@nestjs/common';
import {
  ERROR_CODES,
  JOIN_REQUEST_MAX_PENDING,
  type AcceptJoinRequestInput,
  type CreateJoinRequestInput,
  type Pagination,
  type TeacherSearchQuery,
} from '@vocab/shared';
import { ok, paginated } from '../../common/base/pagination';
import { AppError } from '../../common/errors/app-error';
import { NotificationsService } from '../notifications/notifications.service';
import { JoinRequestsRepository } from './join-requests.repository';

const requestNotFound = () =>
  new AppError(
    ERROR_CODES.JOIN_REQUEST_NOT_FOUND,
    'Yêu cầu vào lớp không còn nữa',
    HttpStatus.NOT_FOUND,
  );
const classNotFound = () =>
  new AppError(ERROR_CODES.CLASS_NOT_FOUND, 'Không tìm thấy lớp', HttpStatus.NOT_FOUND);

/** Link mời của giáo viên và yêu cầu xin vào lớp của học sinh. */
@Injectable()
export class JoinRequestsService {
  constructor(
    private readonly requests: JoinRequestsRepository,
    private readonly notifications: NotificationsService,
  ) {}

  async invite(joinCode: string) {
    const found = await this.requests.findInvite(joinCode);
    if (!found) throw classNotFound();
    return ok({ className: found.name, teacherName: found.teacher.displayName });
  }

  async searchTeachers(viewerId: string, query: TeacherSearchQuery) {
    const { items, total } = await this.requests.searchTeachers(viewerId, query);
    return paginated(items, total, query);
  }

  async create(userId: string, { teacherId }: CreateJoinRequestInput) {
    const now = new Date();
    await this.requests.clearExpired(userId, now);
    const existing = await this.requests.findOwn(teacherId, userId);
    if (existing?.status === 'declined') {
      throw new AppError(
        ERROR_CODES.JOIN_REQUEST_DECLINED,
        'Giáo viên chưa nhận yêu cầu trước, hãy xin link mời hoặc mã lớp',
        HttpStatus.CONFLICT,
      );
    }
    if (existing) return ok(existing);
    if (!(await this.requests.findTeacher(teacherId))) {
      throw new AppError(
        ERROR_CODES.JOIN_REQUEST_TEACHER_NOT_FOUND,
        'Giáo viên này chưa có lớp nào đang mở',
        HttpStatus.NOT_FOUND,
      );
    }
    if ((await this.requests.countPending(userId)) >= JOIN_REQUEST_MAX_PENDING) {
      throw new AppError(
        ERROR_CODES.JOIN_REQUEST_LIMIT,
        `Mỗi người chỉ có tối đa ${JOIN_REQUEST_MAX_PENDING} yêu cầu đang chờ`,
        HttpStatus.CONFLICT,
      );
    }
    const { request, studentName } = await this.requests.create(teacherId, userId);
    if (!(await this.requests.wasNotifiedToday(teacherId, userId, now))) {
      await this.notifications.notify([teacherId], {
        type: 'JOIN_REQUEST',
        data: { studentId: userId, studentName },
        href: '/classes',
      });
    }
    return ok(request);
  }

  async listMine(userId: string, query: Pagination) {
    await this.requests.clearExpired(userId, new Date());
    const { items, total } = await this.requests.findMine(userId, query);
    return paginated(items, total, query);
  }

  async withdraw(id: string, userId: string): Promise<void> {
    if (!(await this.requests.withdraw(id, userId))) throw requestNotFound();
  }

  async listForTeacher(teacherId: string, query: Pagination) {
    const { items, total } = await this.requests.findForTeacher(teacherId, query);
    return paginated(items, total, query);
  }

  async accept(id: string, teacherId: string, { classId }: AcceptJoinRequestInput): Promise<void> {
    const klass = await this.requests.findActiveClass(classId, teacherId);
    if (!klass) throw classNotFound();
    const studentId = await this.requests.accept(id, teacherId, klass.id);
    if (!studentId) throw requestNotFound();
    await this.notifications.notify([studentId], {
      type: 'JOIN_ACCEPTED',
      data: { className: klass.name, teacherName: klass.teacher.displayName },
      href: '/classes',
    });
  }

  async decline(id: string, teacherId: string): Promise<void> {
    if (!(await this.requests.decline(id, teacherId, new Date()))) throw requestNotFound();
  }
}
