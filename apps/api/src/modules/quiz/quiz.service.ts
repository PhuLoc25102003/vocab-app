import { createHash, randomBytes } from 'node:crypto';
import { HttpStatus, Injectable } from '@nestjs/common';
import {
  buildQuizQuestions,
  ERROR_CODES,
  gradeQuiz,
  QUIZ_LATE_GRACE_MS,
  QUIZ_MAX_ENTRIES,
  QUIZ_OPEN_HOURS,
  quizGradedAnswerSchema,
  quizPaperQuestionSchema,
  quizQuestionSchema,
  quizSkillSchema,
  shuffled,
  type CreateQuizRoomInput,
  type Pagination,
  type QuizGradedAnswer,
  type QuizQuestion,
  type QuizRoom,
  type SubmitQuizInput,
} from '@vocab/shared';
import { isUniqueViolation, withFreshJoinCode } from '../../common/base/join-code';
import { ok, paginated } from '../../common/base/pagination';
import { AppError } from '../../common/errors/app-error';
import { QuizRepository } from './quiz.repository';

const MINUTE_MS = 60 * 1000;
const OPEN_MS = QUIZ_OPEN_HOURS * 60 * MINUTE_MS;

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');
/** Cột Json do chính service này ghi, đọc lại qua schema để có kiểu đúng. */
const readQuestions = (value: unknown): QuizQuestion[] => quizQuestionSchema.array().parse(value);
const readAnswers = (value: unknown): QuizGradedAnswer[] =>
  quizGradedAnswerSchema.array().parse(value);

const roomNotFound = () =>
  new AppError(
    ERROR_CODES.QUIZ_NOT_FOUND,
    'Không tìm thấy phòng kiểm tra. Hãy xem lại mã.',
    HttpStatus.NOT_FOUND,
  );
const entryNotFound = () =>
  new AppError(
    ERROR_CODES.QUIZ_ENTRY_NOT_FOUND,
    'Lượt làm bài này không còn. Hãy vào lại phòng.',
    HttpStatus.NOT_FOUND,
  );

interface RoomRow {
  id: string;
  code: string;
  title: string;
  skills: string[];
  questionCount: number;
  timeLimitMinutes: number | null;
  showAnswers: boolean;
  closesAt: Date;
  createdAt: Date;
}

interface EntryCounts {
  entryCount: number;
  submittedCount: number;
  averageCorrect: number | null;
}

function toRoom(room: RoomRow, counts: EntryCounts | undefined, now: Date): QuizRoom {
  const average = counts?.averageCorrect ?? null;
  return {
    id: room.id,
    code: room.code,
    title: room.title,
    skills: quizSkillSchema.array().parse(room.skills),
    questionCount: room.questionCount,
    timeLimitMinutes: room.timeLimitMinutes,
    showAnswers: room.showAnswers,
    open: room.closesAt > now,
    closesAt: room.closesAt.toISOString(),
    createdAt: room.createdAt.toISOString(),
    entryCount: counts?.entryCount ?? 0,
    submittedCount: counts?.submittedCount ?? 0,
    averageScore: average === null ? null : Math.round((average * 100) / room.questionCount),
  };
}

/** Nộp quá thời gian làm bài, đã trừ phần bù cho mạng chậm. */
export function isLateEntry(
  startedAt: Date,
  submittedAt: Date | null,
  timeLimitMinutes: number | null,
): boolean {
  return (
    submittedAt !== null &&
    timeLimitMinutes !== null &&
    submittedAt.getTime() - startedAt.getTime() > timeLimitMinutes * MINUTE_MS + QUIZ_LATE_GRACE_MS
  );
}

/** Tắt "xem đáp án ngay" thì đợi phòng đóng, để em nộp sớm không chỉ bài cho em đang làm. */
const canSeeAnswers = (room: { showAnswers: boolean; closesAt: Date }, now: Date) =>
  room.showAnswers || room.closesAt <= now;

function toResult(questions: QuizQuestion[], graded: QuizGradedAnswer[], showAnswers: boolean) {
  const answers = new Map(graded.map((answer) => [answer.questionId, answer]));
  return {
    correct: graded.filter(({ isCorrect }) => isCorrect).length,
    total: questions.length,
    review: showAnswers
      ? questions.map(({ id, term, expected }) => ({
          questionId: id,
          value: answers.get(id)?.value ?? '',
          isCorrect: answers.get(id)?.isCorrect ?? false,
          term,
          expected,
        }))
      : null,
  };
}

@Injectable()
export class QuizService {
  constructor(private readonly quiz: QuizRepository) {}

  async create(teacherId: string, dto: CreateQuizRoomInput, now = new Date()) {
    const set = await this.quiz.findUsableSet(dto.setId, teacherId);
    if (!set) {
      throw new AppError(ERROR_CODES.SET_NOT_FOUND, 'Không tìm thấy bộ từ', HttpStatus.NOT_FOUND);
    }
    if (set.cards.length === 0) {
      throw new AppError(
        ERROR_CODES.SET_HAS_NO_CARDS,
        'Bộ từ chưa có thẻ nào',
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }
    const questions = buildQuizQuestions(set.cards, {
      skills: dto.skills,
      count: dto.questionCount,
    });
    if (questions.length === 0) {
      throw new AppError(
        ERROR_CODES.NO_QUESTIONS_FOR_MODE,
        'Bộ từ này không ra được câu hỏi cho kỹ năng đã chọn. Hãy chọn thêm kỹ năng khác.',
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }
    const { id } = await withFreshJoinCode((code) =>
      this.quiz.create(
        {
          teacherId,
          title: dto.title,
          termLang: set.termLang,
          defLang: set.defLang,
          skills: dto.skills,
          questions,
          timeLimitMinutes: dto.timeLimitMinutes,
          showAnswers: dto.showAnswers,
          closesAt: new Date(now.getTime() + OPEN_MS),
        },
        code,
      ),
    );
    return this.get(id, now);
  }

  async list(teacherId: string, query: Pagination, now = new Date()) {
    const { items, total } = await this.quiz.findByTeacher(teacherId, query);
    const counts = await this.quiz.countEntries(items.map(({ id }) => id));
    return paginated(
      items.map((room) => toRoom(room, counts.get(room.id), now)),
      total,
      query,
    );
  }

  async get(id: string, now = new Date()) {
    const [room, counts] = await Promise.all([
      this.quiz.findById(id),
      this.quiz.countEntries([id]),
    ]);
    if (!room) throw roomNotFound();
    return ok({
      ...toRoom(room, counts.get(id), now),
      termLang: room.termLang,
      defLang: room.defLang,
      questions: readQuestions(room.questions),
    });
  }

  /** Đóng phòng: em đang làm vẫn nộp được, không ai vào thêm. */
  async setOpen(id: string, open: boolean, now = new Date()) {
    await this.quiz.setClosesAt(id, open ? new Date(now.getTime() + OPEN_MS) : now);
    return this.get(id, now);
  }

  remove(id: string): Promise<void> {
    return this.quiz.delete(id);
  }

  async listEntries(id: string, query: Pagination) {
    const [room, { items, total }] = await Promise.all([
      this.quiz.findById(id),
      this.quiz.findEntries(id, query),
    ]);
    if (!room) throw roomNotFound();
    return paginated(
      items.map((entry) => ({
        id: entry.id,
        name: entry.name,
        startedAt: entry.startedAt.toISOString(),
        submittedAt: entry.submittedAt?.toISOString() ?? null,
        correct: entry.correct,
        late: isLateEntry(entry.startedAt, entry.submittedAt, room.timeLimitMinutes),
        answers: readAnswers(entry.answers),
      })),
      total,
      query,
    );
  }

  async removeEntry(roomId: string, entryId: string): Promise<void> {
    if (!(await this.quiz.deleteEntry(roomId, entryId))) throw entryNotFound();
  }

  private async findRoom(code: string) {
    const room = await this.quiz.findByCode(code);
    if (!room) throw roomNotFound();
    return room;
  }

  async invite(code: string, now = new Date()) {
    const room = await this.findRoom(code);
    return ok({
      code: room.code,
      title: room.title,
      teacherName: room.teacher.displayName,
      skills: quizSkillSchema.array().parse(room.skills),
      questionCount: room.questionCount,
      timeLimitMinutes: room.timeLimitMinutes,
      open: room.closesAt > now,
    });
  }

  /** Cả lớp chung câu hỏi để so được từ nào khó, chỉ đảo thứ tự câu và lựa chọn để khó chép bài. */
  async join(code: string, name: string, userId: string | null = null, now = new Date()) {
    const room = await this.findRoom(code);
    if (room.closesAt <= now) {
      throw new AppError(
        ERROR_CODES.QUIZ_CLOSED,
        'Phòng kiểm tra đã đóng. Hãy hỏi lại giáo viên.',
        HttpStatus.CONFLICT,
      );
    }
    if (room._count.entries >= QUIZ_MAX_ENTRIES) {
      throw new AppError(
        ERROR_CODES.QUIZ_FULL,
        `Phòng đã đủ ${QUIZ_MAX_ENTRIES} người. Hãy báo giáo viên mở phòng khác.`,
        HttpStatus.CONFLICT,
      );
    }
    const token = randomBytes(32).toString('base64url');
    const entry = await this.createEntry({ roomId: room.id, userId, name }, token);
    // Schema của đề bỏ `expected` và `term`, nên đáp án không ra khỏi API.
    const questions = quizPaperQuestionSchema
      .array()
      .parse(shuffled(readQuestions(room.questions)))
      .map((question) =>
        question.choices ? { ...question, choices: shuffled(question.choices) } : question,
      );
    return ok({
      entryId: entry.id,
      token,
      name,
      title: room.title,
      termLang: room.termLang,
      defLang: room.defLang,
      timeLimitMinutes: room.timeLimitMinutes,
      questions,
      saved: userId !== null,
    });
  }

  private async createEntry(
    entry: { roomId: string; userId: string | null; name: string },
    token: string,
  ) {
    try {
      return await this.quiz.createEntry({
        ...entry,
        nameKey: entry.name.normalize('NFC').toLowerCase(),
        tokenHash: hashToken(token),
      });
    } catch (error) {
      if (!isUniqueViolation(error)) throw error;
      throw new AppError(
        ERROR_CODES.QUIZ_NAME_TAKEN,
        'Tên này đã có trong phòng. Hãy thêm họ hoặc lớp, hoặc nhờ giáo viên xoá lượt cũ.',
        HttpStatus.CONFLICT,
      );
    }
  }

  async submit(entryId: string, { token, answers }: SubmitQuizInput, now = new Date()) {
    const tokenHash = hashToken(token);
    const entry = await this.quiz.findEntryByToken(entryId, tokenHash);
    if (!entry) throw entryNotFound();
    const showAnswers = canSeeAnswers(entry.room, now);
    const questions = readQuestions(entry.room.questions);
    if (entry.submittedAt) {
      return ok(toResult(questions, readAnswers(entry.answers), showAnswers));
    }
    const { graded, correct } = gradeQuiz(questions, answers);
    if (await this.quiz.submitEntry(entryId, correct, graded, now)) {
      return ok(toResult(questions, graded, showAnswers));
    }
    // Hai lần nộp chạy cùng lúc: giữ bài đến trước. Giáo viên vừa xoá lượt thì báo không còn.
    const saved = await this.quiz.findEntryByToken(entryId, tokenHash);
    if (!saved) throw entryNotFound();
    return ok(toResult(questions, readAnswers(saved.answers), showAnswers));
  }

  /** Bài đã nộp khi đang đăng nhập, mới nhất trước. */
  async listMine(userId: string, query: Pagination) {
    const { items, total } = await this.quiz.findSubmittedByUser(userId, query);
    return paginated(
      items.map(({ id, correct, submittedAt, room }) => ({
        id,
        title: room.title,
        teacherName: room.teacher.displayName,
        correct,
        total: room.questionCount,
        submittedAt: submittedAt!.toISOString(),
      })),
      total,
      query,
    );
  }

  async getMine(id: string, now = new Date()) {
    const entry = await this.quiz.findSubmittedEntry(id);
    if (!entry?.submittedAt) throw entryNotFound();
    const { room } = entry;
    return ok({
      id: entry.id,
      title: room.title,
      teacherName: room.teacher.displayName,
      submittedAt: entry.submittedAt.toISOString(),
      name: entry.name,
      termLang: room.termLang,
      defLang: room.defLang,
      ...toResult(
        readQuestions(room.questions),
        readAnswers(entry.answers),
        canSeeAnswers(room, now),
      ),
    });
  }
}
