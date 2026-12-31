import { HttpStatus, Injectable } from '@nestjs/common';
import {
  checkSentence,
  sentenceFeedbackSchema,
  sentenceKey,
  ERROR_CODES,
  getMode,
  HARD_WORD_RULES,
  type HardWordSetList,
  learnLevel,
  isModeAvailable,
  xpKindOf,
  type Pagination,
  type GradeSentencesDto,
  type GradeSentencesResult,
  type SentenceFeedback,
  type StartSessionDto,
  type SubmitAnswersDto,
} from '@vocab/shared';
import { ok, paginated, toSkipTake } from '../../common/base/pagination';
import { AppError } from '../../common/errors/app-error';
import type { SetViewer } from '../sets/sets.repository';
import { BadgeService } from '../progress/badge.service';
import { StreakService } from '../progress/streak.service';
import { SentenceGraderService } from './sentence-grader.service';
import { StudyRepository, type GradedAnswer } from './study.repository';

function setNotFound(): AppError {
  return new AppError(ERROR_CODES.SET_NOT_FOUND, 'Không tìm thấy bộ từ', HttpStatus.NOT_FOUND);
}

function sessionNotFound(): AppError {
  return new AppError(ERROR_CODES.NOT_FOUND, 'Không tìm thấy phiên học', HttpStatus.NOT_FOUND);
}

/** Điểm tính theo lần trả lời đầu của mỗi thẻ, nên gửi lại một lô không làm đổi điểm. */
function attemptKey({
  cardId,
  answer,
  timeMs,
}: {
  cardId: string;
  answer: string;
  timeMs: number;
}): string {
  return JSON.stringify([cardId, answer, timeMs]);
}

function summarize(attempts: { cardId: string; isCorrect: boolean }[]) {
  const firstResults = new Map<string, boolean>();
  for (const { cardId, isCorrect } of attempts) {
    if (!firstResults.has(cardId)) {
      firstResults.set(cardId, isCorrect);
    }
  }
  const wrongCardIds = [...firstResults].filter(([, correct]) => !correct).map(([id]) => id);
  return {
    total: firstResults.size,
    correct: firstResults.size - wrongCardIds.length,
    wrongCardIds,
  };
}

@Injectable()
export class StudyService {
  constructor(
    private readonly study: StudyRepository,
    private readonly streak: StreakService,
    private readonly badges: BadgeService,
    private readonly grader: SentenceGraderService,
  ) {}

  async start(
    viewer: SetViewer,
    { setId, mode, limit, dueOnly, cardIds, assignmentId }: StartSessionDto,
  ) {
    if (!isModeAvailable(mode)) {
      throw new AppError(
        ERROR_CODES.STUDY_MODE_UNAVAILABLE,
        'Chế độ học này chưa có',
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }
    if (assignmentId) {
      const assignment = await this.study.findAssignmentForMember(assignmentId, viewer.id);
      if (!assignment) {
        throw new AppError(
          ERROR_CODES.ASSIGNMENT_NOT_FOUND,
          'Không tìm thấy bài giao',
          HttpStatus.NOT_FOUND,
        );
      }
      const modes = assignment.modes.length ? assignment.modes : [assignment.mode];
      if (assignment.setId !== setId || !modes.includes(mode)) {
        throw new AppError(
          ERROR_CODES.VALIDATION_ERROR,
          'Chế độ hoặc bộ từ không thuộc bài giao này',
          HttpStatus.UNPROCESSABLE_ENTITY,
          [{ path: 'mode', code: 'not_in_assignment', message: 'Chế độ không thuộc bài giao' }],
        );
      }
    }
    const set = await this.study.findSet(setId, viewer, dueOnly ? new Date() : undefined);
    if (!set) {
      throw setNotFound();
    }
    const selected = cardIds ? new Set(cardIds) : null;
    const cards = selected ? set.cards.filter(({ id }) => selected.has(id)) : set.cards;
    if (dueOnly && cards.length === 0) {
      throw new AppError(
        ERROR_CODES.NO_CARDS_DUE,
        'Bộ từ này không còn thẻ đến hạn',
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }
    if (cards.length === 0) {
      throw new AppError(
        ERROR_CODES.SET_HAS_NO_CARDS,
        'Bộ từ này chưa có thẻ',
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }

    const progress = await this.study.findProgress(
      viewer.id,
      cards.map(({ id }) => id),
    );
    const byCard = new Map(progress.map((item) => [item.cardId, item]));
    const leveled = cards.map((card) => ({
      ...card,
      level: learnLevel(byCard.get(card.id) ?? null),
    }));
    const questions = getMode(mode).buildQuestions(leveled, { limit });
    if (questions.length === 0) {
      throw new AppError(
        ERROR_CODES.NO_QUESTIONS_FOR_MODE,
        'Bộ từ chưa có thẻ phù hợp với chế độ này',
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }
    const session = await this.study.createSession(
      viewer.id,
      setId,
      mode,
      questions.length,
      assignmentId,
    );
    const languages = { term: set.termLang, definition: set.defLang };
    return ok({ session, questions, languages });
  }

  async listDueSets(viewer: SetViewer, query: Pagination) {
    const now = new Date();
    const [[sets, total, dueCards], nextDueAt] = await Promise.all([
      this.study.findDueSets(viewer, query, now),
      this.study.findNextDue(viewer, now),
    ]);
    const items = sets.map(({ id, title, _count }) => ({
      setId: id,
      title,
      dueCount: _count.cards,
    }));
    return { ...paginated(items, total, query), summary: { dueCards, nextDueAt } };
  }

  /** Gom từ hay sai theo bộ, bộ nhiều từ hay sai nhất trước. */
  async listHardWords(viewer: SetViewer, query: Pagination) {
    const rows = await this.study.findHardWords(viewer);
    const sets = new Map<string, HardWordSetList['data'][number]>();
    for (const { cardId, lapses, card } of rows) {
      let entry = sets.get(card.set.id);
      if (!entry) {
        entry = {
          setId: card.set.id,
          title: card.set.title,
          hardCount: 0,
          cardIds: [],
          preview: [],
        };
        sets.set(card.set.id, entry);
      }
      entry.hardCount += 1;
      if (entry.cardIds.length < HARD_WORD_RULES.sessionMax) entry.cardIds.push(cardId);
      if (entry.preview.length < HARD_WORD_RULES.previewSize) {
        entry.preview.push({ term: card.term, lapses });
      }
    }
    const all = [...sets.values()].sort(
      (a, b) => b.hardCount - a.hardCount || a.title.localeCompare(b.title, 'vi'),
    );
    const { skip, take } = toSkipTake(query);
    return {
      ...paginated(all.slice(skip, skip + take), all.length, query),
      summary: { hardCards: rows.length },
    };
  }

  /** Phiên còn mở và bộ từ người học còn xem được. */
  private async openSession(id: string, viewer: SetViewer) {
    const session = await this.study.findSession(id);
    if (!session) {
      throw sessionNotFound();
    }
    if (session.finishedAt) {
      throw new AppError(
        ERROR_CODES.STUDY_SESSION_FINISHED,
        'Phiên học đã kết thúc',
        HttpStatus.CONFLICT,
      );
    }
    const set = await this.study.findSet(session.setId, viewer);
    if (!set) {
      throw setNotFound();
    }
    return { session, set };
  }

  async submitAnswers(id: string, viewer: SetViewer, { answers }: SubmitAnswersDto) {
    const { session, set } = await this.openSession(id, viewer);
    const strategy = getMode(session.mode);
    const questions = new Map(strategy.buildQuestions(set.cards, {}).map((q) => [q.id, q]));
    const terms = new Map(set.cards.map(({ id, term }) => [id, term]));
    const graded: GradedAnswer[] = [];
    const results = [];
    // Thẻ có thể bị xoá khi đang học. Bỏ qua để lô đáp án còn lại vẫn được lưu.
    for (const answer of answers) {
      const question = questions.get(answer.questionId);
      if (question) {
        const result = strategy.grade(question, answer);
        results.push({ questionId: question.id, ...result });
        graded.push({
          cardId: question.cardId,
          answer: answer.value,
          isCorrect: result.isCorrect,
          timeMs: answer.timeMs,
          xpKind: xpKindOf({
            mode: session.mode,
            cardId: question.cardId,
            answer: answer.value,
            term: terms.get(question.cardId) ?? '',
          }),
        });
      }
    }

    const xpEarned = await this.persist(viewer.id, id, graded);
    return ok({ results, ignored: answers.length - graded.length, xpEarned });
  }

  /** Lưu đáp án chưa lưu, cập nhật lịch ôn và chuỗi ngày học, trả XP của lô. */
  private async persist(userId: string, id: string, graded: GradedAnswer[]): Promise<number> {
    // Trình duyệt có thể gửi lại một lô khi tải lại trang, lịch ôn không được tính hai lần.
    const seen = new Set((await this.study.findAttemptKeys(id)).map(attemptKey));
    const fresh = graded.filter((attempt) => {
      const key = attemptKey(attempt);
      const isNew = !seen.has(key);
      seen.add(key);
      return isNew;
    });

    const now = new Date();
    const xpEarned = fresh.length > 0 ? await this.study.saveAnswers(userId, id, fresh, now) : 0;
    if (fresh.length > 0) {
      // Học hôm nay mà bỏ lỡ hôm qua thì dùng thẻ giữ chuỗi ngay, không chờ mở Tổng quan.
      await this.streak.refresh(userId, now);
    }
    return xpEarned;
  }

  /**
   * Đặt câu: lọc bằng code trước, chỉ câu qua bước lọc mới gửi AI, cả lô trong một lượt. Câu đúng
   * khi AI cho từ 1 điểm (em đã dùng đúng nghĩa của từ).
   */
  async gradeSentences(id: string, viewer: SetViewer, { answers }: GradeSentencesDto) {
    const { session, set } = await this.openSession(id, viewer);
    if (session.mode !== 'SENTENCE') {
      throw new AppError(
        ERROR_CODES.STUDY_MODE_UNAVAILABLE,
        'Phiên học này không phải chế độ Đặt câu',
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }
    const cards = new Map(set.cards.map((card) => [card.id, card]));
    // Câu trùng trong cùng vòng cũng bị loại: mỗi câu chỉ được chấm một lần.
    const keys = new Set<string>();
    const checked = answers.flatMap((answer) => {
      const card = cards.get(answer.questionId);
      if (!card) return [];
      const key = sentenceKey(answer.value);
      let problem = checkSentence(card.term, answer.value, card.example);
      if (!problem && keys.has(key)) problem = 'duplicate';
      keys.add(key);
      return [{ answer, card, key, problem }];
    });
    const valid = checked.filter(({ problem }) => problem === null);

    // Nộp lại đúng câu đã được AI chấm thì dùng lại kết quả cũ, không tốn lượt.
    const previous = new Map<string, SentenceFeedback>();
    if (valid.length > 0) {
      const rows = await this.study.findGradedSentences(
        viewer.id,
        valid.map(({ card }) => card.id),
      );
      for (const row of rows) {
        const parsed = sentenceFeedbackSchema.safeParse(row.feedback);
        const key = `${row.cardId}|${sentenceKey(row.answer)}`;
        if (parsed.success && parsed.data.aiGraded && !previous.has(key)) {
          previous.set(key, parsed.data);
        }
      }
    }
    const feedbackOf = new Map<string, SentenceFeedback>();
    const fresh = valid.filter(({ answer, card, key }) => {
      const cached = previous.get(`${card.id}|${key}`);
      if (cached) feedbackOf.set(answer.questionId, cached);
      return !cached;
    });
    const { grades, remainingToday } =
      fresh.length > 0
        ? await this.grader.grade(
            viewer.id,
            fresh.map(({ card, answer }) => ({
              term: card.term,
              meaning: card.definition,
              sentence: answer.value.trim(),
            })),
            set.termLang,
          )
        : { grades: [], remainingToday: null };
    fresh.forEach(({ answer }, index) => feedbackOf.set(answer.questionId, grades[index]!));

    const results: GradeSentencesResult['results'] = checked.map(({ answer, card, problem }) => {
      const feedback = feedbackOf.get(answer.questionId) ?? null;
      return {
        questionId: answer.questionId,
        isCorrect: feedback !== null && feedback.score >= 1,
        expected: card.term,
        problem,
        feedback,
      };
    });
    const graded: GradedAnswer[] = checked.map(({ answer, card }, index) => ({
      cardId: card.id,
      answer: answer.value,
      isCorrect: results[index]!.isCorrect,
      timeMs: answer.timeMs,
      xpKind: 'recall',
      feedback: feedbackOf.get(answer.questionId) ?? null,
    }));
    const xpEarned = await this.persist(viewer.id, id, graded);
    return ok({ results, xpEarned, remainingToday });
  }

  async finish(id: string, userId: string) {
    const { correct, total, wrongCardIds } = summarize(await this.study.findAttempts(id));
    const session = await this.study.finishSession(id, correct, total, new Date());
    if (!session) {
      throw sessionNotFound();
    }
    const [xpEarned, newBadges] = await Promise.all([
      this.study.sumSessionXp(id),
      this.badges.award(userId),
    ]);
    return ok({ session, wrongCardIds, xpEarned, newBadges });
  }
}
