import { HttpStatus, Injectable } from '@nestjs/common';
import {
  ERROR_CODES,
  type AssignmentResultListQuery,
  type Pagination,
  type ProgressStatus,
  type Submission,
} from '@vocab/shared';
import { ok, paginated } from '../../common/base/pagination';
import { AppError } from '../../common/errors/app-error';
import { legacyStatus, mustDo } from './assignment-rules';
import { AssignmentsRepository } from './assignments.repository';
import { modeProgress, progressStatus } from './assignments.service';
import { ClassResultsRepository, type AssignmentTarget } from './class-results.repository';

interface StoredSubmission {
  submittedAt: Date;
  score: number | null;
  late: boolean;
}

const toSubmission = ({ submittedAt, score, late }: StoredSubmission): Submission => ({
  submittedAt: submittedAt.toISOString(),
  score,
  late,
});

/**
 * Các trường cũ (`status`, `completedAt`, `correct`, `total`) suy ra từ bài nộp để mọi màn hình
 * nói cùng một điều (issue #496). Phiên tự học ngoài bài giao không còn được tính là đã làm.
 */
const legacyFields = (progress: ProgressStatus, submission: Submission | null) => ({
  status: legacyStatus(progress),
  completedAt: submission?.submittedAt ?? null,
  correct: null,
  total: null,
});

/** Điểm trung bình phần trăm, làm tròn một chữ số, `null` khi chưa có điểm nào. */
export function averageOf(scores: readonly (number | null)[]): number | null {
  const graded = scores.filter((score): score is number => score !== null);
  return graded.length
    ? Math.round((graded.reduce((sum, score) => sum + score, 0) / graded.length) * 10) / 10
    : null;
}

@Injectable()
export class ClassResultsService {
  constructor(
    private readonly results: ClassResultsRepository,
    private readonly assignments: AssignmentsRepository,
  ) {}

  private async target(classId: string, assignmentId: string): Promise<AssignmentTarget> {
    const target = await this.results.findAssignment(classId, assignmentId);
    if (!target) {
      throw new AppError(
        ERROR_CODES.ASSIGNMENT_NOT_FOUND,
        'Không tìm thấy bài giao',
        HttpStatus.NOT_FOUND,
      );
    }
    return target;
  }

  /** Học sinh phải làm bài này (`mustDo`), ai vào lớp trước đứng trước, kèm trạng thái bài nộp. */
  private async rows(classId: string, target: AssignmentTarget, now: Date) {
    const members = await this.results.findMembers(classId);
    const { modes, submissions, sessions } = await this.results.findSubmissionData(
      target.id,
      members.map(({ userId }) => userId),
    );
    const dueAt = target.dueAt?.toISOString() ?? null;
    return members.flatMap((member) => {
      const found = submissions.find((item) => item.userId === member.userId);
      if (!mustDo(member.joinedAt, target.dueAt, Boolean(found))) return [];
      const submission = found ? toSubmission(found) : null;
      const modeScores = modeProgress(
        modes,
        sessions.filter((session) => session.userId === member.userId),
      );
      const done = modeScores.filter((item) => item.done).length;
      const status = progressStatus(submission, done, dueAt, now);
      return [
        {
          userId: member.userId,
          displayName: member.displayName,
          ...legacyFields(status, submission),
          progressStatus: status,
          submission,
          modeScores,
        },
      ];
    });
  }

  /** Số liệu cả lớp của một bài giao, mẫu số là học sinh phải làm bài. */
  async summary(classId: string, assignmentId: string, now = new Date()) {
    const target = await this.target(classId, assignmentId);
    const [rows, hardCards] = await Promise.all([
      this.rows(classId, target, now),
      this.results.findHardCards(classId, target),
    ]);
    const count = (status: ProgressStatus) =>
      rows.filter(({ progressStatus }) => progressStatus === status).length;
    const submittedCount = count('submitted');
    const lateCount = count('late');
    const missedCount = count('missed');
    return ok({
      memberCount: rows.length,
      doneCount: submittedCount + lateCount,
      overdueCount: missedCount,
      submittedCount,
      lateCount,
      missedCount,
      averageScore: averageOf(rows.map(({ submission }) => submission?.score ?? null)),
      hardCards,
    });
  }

  /** Kết quả từng học sinh của một bài giao. Lọc theo trạng thái nên tính cả lớp rồi mới cắt trang. */
  async assignmentResults(
    classId: string,
    assignmentId: string,
    query: AssignmentResultListQuery,
    now = new Date(),
  ) {
    const target = await this.target(classId, assignmentId);
    const rows = (await this.rows(classId, target, now)).filter(
      (row) => !query.status || row.progressStatus === query.status,
    );
    const start = (query.page - 1) * query.limit;
    return paginated(rows.slice(start, start + query.limit), rows.length, query);
  }

  /** Kết quả của một học sinh qua các bài em phải làm, hạn gần nhất trước. */
  async memberResults(classId: string, userId: string, query: Pagination, now = new Date()) {
    const joinedAt = await this.results.findMember(classId, userId);
    if (!joinedAt) {
      throw new AppError(
        ERROR_CODES.CLASS_MEMBER_NOT_FOUND,
        'Học sinh không ở trong lớp',
        HttpStatus.NOT_FOUND,
      );
    }
    const found = await this.assignments.findByClass(
      classId,
      { ...query, status: 'all', sort: 'due' },
      now,
      { userId, joinedAt },
    );
    const { submissions, sessions } = await this.results.findMemberWork(
      userId,
      found.items.map(({ id }) => id),
    );
    const data = found.items.map(({ submittedCount: _s, memberCount: _m, ...item }) => {
      const stored = submissions.find(({ assignmentId }) => assignmentId === item.id);
      const submission = stored ? toSubmission(stored) : null;
      const done = new Set(
        sessions.filter(({ assignmentId }) => assignmentId === item.id).map(({ mode }) => mode),
      ).size;
      const status = progressStatus(submission, done, item.dueAt, now);
      return { ...item, ...legacyFields(status, submission), progressStatus: status, submission };
    });
    return paginated(data, found.total, query);
  }
}
