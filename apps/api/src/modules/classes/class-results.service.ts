import { HttpStatus, Injectable } from '@nestjs/common';
import {
  ASSIGNMENT_SENTENCE_LIMIT,
  cardMastery,
  ERROR_CODES,
  isHardWord,
  MEMBER_INSIGHT_LIMITS,
  sentenceFeedbackSchema,
  type ReportRange,
  startOfStudyDay,
  toStudyDay,
  type AssignmentResultListQuery,
  type MemberInsights,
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

const DAY_MS = 86_400_000;
const MINUTE_MS = 60_000;

export interface InsightInput {
  cards: {
    id: string;
    term: string;
    definition: string;
    progress: { interval: number; lapses: number; lastResult: boolean | null }[];
  }[];
  attempts: { createdAt: Date; timeMs: number }[];
  lastStudiedAt: Date | null;
  submissions: {
    assignmentId: string;
    submittedAt: Date;
    score: number | null;
    late: boolean;
    assignment: { set: { title: string } };
  }[];
}

/** Ngày bắt đầu khung `days` ngày học (giờ Việt Nam) tính tới hôm nay. */
export const insightSince = (now: Date, days: number = MEMBER_INSIGHT_LIMITS.days) =>
  new Date(startOfStudyDay(now).getTime() - (days - 1) * DAY_MS);

/** Hồ sơ học sinh (issue #496): độ thuộc từ, mức chăm chỉ 7 ngày, xu hướng điểm, từ hay sai. */
export function buildMemberInsights(
  input: InsightInput,
  now = new Date(),
  range: number = MEMBER_INSIGHT_LIMITS.days,
): MemberInsights {
  const words = { total: input.cards.length, mastered: 0, learning: 0, hard: 0, notStarted: 0 };
  const hardWords: MemberInsights['hardWords'] = [];
  for (const card of input.cards) {
    const [progress] = card.progress;
    if (!progress) words.notStarted += 1;
    else if (cardMastery(progress) === 'mastered') words.mastered += 1;
    else if (isHardWord(progress)) {
      words.hard += 1;
      hardWords.push({
        cardId: card.id,
        term: card.term,
        definition: card.definition,
        lapses: progress.lapses,
      });
    } else words.learning += 1;
  }

  const since = insightSince(now, range);
  const perDay = new Map<string, number>();
  let ms = 0;
  for (const { createdAt, timeMs } of input.attempts) {
    const day = toStudyDay(createdAt);
    perDay.set(day, (perDay.get(day) ?? 0) + 1);
    ms += Math.min(Math.max(timeMs, 0), MINUTE_MS);
  }
  const days = Array.from({ length: range }, (_, index) => {
    const day = toStudyDay(new Date(since.getTime() + index * DAY_MS));
    return { day, answers: perDay.get(day) ?? 0 };
  });

  return {
    words,
    activity: {
      days,
      activeDays: days.filter(({ answers }) => answers > 0).length,
      answers: input.attempts.length,
      minutes: Math.round(ms / MINUTE_MS),
      lastStudiedAt: input.lastStudiedAt?.toISOString() ?? null,
    },
    scores: input.submissions
      .flatMap(({ assignmentId, submittedAt, score, late, assignment }) =>
        score === null
          ? []
          : [
              {
                assignmentId,
                setTitle: assignment.set.title,
                submittedAt: submittedAt.toISOString(),
                score,
                late,
              },
            ],
      )
      .reverse(),
    hardWords: hardWords
      .sort((a, b) => b.lapses - a.lapses || a.term.localeCompare(b.term, 'vi'))
      .slice(0, MEMBER_INSIGHT_LIMITS.hardWords),
  };
}

const assignmentNotFound = () =>
  new AppError(ERROR_CODES.ASSIGNMENT_NOT_FOUND, 'Không tìm thấy bài giao', HttpStatus.NOT_FOUND);

@Injectable()
export class ClassResultsService {
  constructor(
    private readonly results: ClassResultsRepository,
    private readonly assignments: AssignmentsRepository,
  ) {}

  private async target(classId: string, assignmentId: string): Promise<AssignmentTarget> {
    const target = await this.results.findAssignment(classId, assignmentId);
    if (!target) throw assignmentNotFound();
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
  async sentences(classId: string, assignmentId: string) {
    const target = await this.target(classId, assignmentId);
    const rows = await this.results.findSentences(classId, target, ASSIGNMENT_SENTENCE_LIMIT);
    return ok(
      rows.map(({ answer, isCorrect, feedback, createdAt, card, session }) => {
        const parsed = sentenceFeedbackSchema.safeParse(feedback);
        return {
          userId: session.user.id,
          displayName: session.user.displayName,
          term: card.term,
          sentence: answer,
          isCorrect,
          feedback: parsed.success ? parsed.data : null,
          createdAt,
        };
      }),
    );
  }

  async summary(classId: string, assignmentId: string, now = new Date()) {
    const target = await this.target(classId, assignmentId);
    const [assignment, rows, hardCards] = await Promise.all([
      this.assignments.findInClass(classId, assignmentId),
      this.rows(classId, target, now),
      this.results.findHardCards(classId, target),
    ]);
    // Bài bị huỷ đúng lúc đang tính.
    if (!assignment) throw assignmentNotFound();
    const count = (status: ProgressStatus) =>
      rows.filter(({ progressStatus }) => progressStatus === status).length;
    const submittedCount = count('submitted');
    const lateCount = count('late');
    const missedCount = count('missed');
    return ok({
      assignment,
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

  private async joinedAt(classId: string, userId: string) {
    const joinedAt = await this.results.findMember(classId, userId);
    if (!joinedAt) {
      throw new AppError(
        ERROR_CODES.CLASS_MEMBER_NOT_FOUND,
        'Học sinh không ở trong lớp',
        HttpStatus.NOT_FOUND,
      );
    }
    return joinedAt;
  }

  async memberInsights(classId: string, userId: string, days: ReportRange = 7, now = new Date()) {
    await this.joinedAt(classId, userId);
    const data = await this.results.findInsightData(
      classId,
      userId,
      insightSince(now, days),
      MEMBER_INSIGHT_LIMITS.scores,
    );
    return ok(buildMemberInsights(data, now, days));
  }

  /** Kết quả của một học sinh qua các bài em phải làm, hạn gần nhất trước. */
  async memberResults(classId: string, userId: string, query: Pagination, now = new Date()) {
    const joinedAt = await this.joinedAt(classId, userId);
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
