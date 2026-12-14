import { describe, expect, it } from 'vitest';
import {
  buildQuizQuestions,
  createQuizRoomSchema,
  gradeQuiz,
  joinQuizSchema,
  quizMark,
  quizStats,
  readQuizCode,
} from '../index';

const cards = Array.from({ length: 12 }, (_, index) => ({
  id: `c${index}`,
  term: `term${index}`,
  definition: `nghĩa ${index}`,
  example: index < 4 ? `I see term${index} here.` : null,
  phonetic: '/x/',
}));
const random = () => 0.4;

describe('buildQuizQuestions', () => {
  it('mỗi từ một câu, chia đều các kỹ năng đã chọn', () => {
    const questions = buildQuizQuestions(cards, {
      skills: ['MCQ', 'WRITE', 'DICTATION', 'CLOZE'],
      count: 12,
      random,
    });
    expect(new Set(questions.map(({ id }) => id)).size).toBe(12);
    for (const skill of ['MCQ', 'WRITE', 'DICTATION'] as const) {
      const own = questions.filter((question) => question.skill === skill);
      expect(own.length).toBeGreaterThanOrEqual(3);
    }
    expect(questions.some(({ skill }) => skill === 'CLOZE')).toBe(true);
    expect(questions.every((question) => !('phonetic' in question))).toBe(true);
  });

  it('kiểm tra lẻ một kỹ năng, giới hạn số câu', () => {
    const questions = buildQuizQuestions(cards, { skills: ['MCQ'], count: 5, random });
    expect(questions).toHaveLength(5);
    for (const { skill, choices, expected } of questions) {
      expect(skill).toBe('MCQ');
      expect(choices).toHaveLength(4);
      expect(choices).toContain(expected);
    }
  });

  it('chỉ Điền từ thì bỏ thẻ không có câu ví dụ, không có thẻ nào thì đề rỗng', () => {
    expect(buildQuizQuestions(cards, { skills: ['CLOZE'], count: 12, random })).toHaveLength(4);
    expect(buildQuizQuestions(cards.slice(4), { skills: ['CLOZE'], count: 5 })).toEqual([]);
    expect(buildQuizQuestions(cards.slice(0, 1), { skills: ['MCQ'], count: 5 })).toEqual([]);
  });
});

describe('chấm và thống kê', () => {
  const questions = buildQuizQuestions(cards, { skills: ['WRITE'], count: 2, random });
  const [first, second] = questions as [(typeof questions)[0], (typeof questions)[0]];

  it('câu bỏ trống là sai, đáp án lạ bị bỏ qua', () => {
    const { graded, correct } = gradeQuiz(questions, [
      { questionId: first.id, value: first.expected.toUpperCase() },
      { questionId: 'khac', value: 'x' },
    ]);
    expect(correct).toBe(1);
    expect(graded.map(({ isCorrect }) => isCorrect)).toEqual([true, false]);
  });

  it('từ nhiều em sai lên đầu, không tính bài chưa nộp', () => {
    const entry = (values: string[], submittedAt: string | null = '2026-12-14') => {
      const { graded, correct } = gradeQuiz(
        questions,
        values.map((value, index) => ({ questionId: questions[index]!.id, value })),
      );
      return { submittedAt, correct, answers: graded };
    };
    const stats = quizStats(questions, [
      entry([first.expected, 'sai']),
      entry([first.expected, second.expected]),
      { submittedAt: null, correct: 0, answers: [] },
    ]);
    expect(stats.submitted).toBe(2);
    expect(stats.average).toBe(75);
    expect(stats.words[0]).toMatchObject({ wrong: 1, correctRate: 50 });
    expect(stats.words[0]?.question.id).toBe(second.id);
    expect(stats.skills).toEqual([{ skill: 'WRITE', questionCount: 2, correctRate: 75 }]);
    expect(quizStats(questions, []).average).toBeNull();
  });

  it('điểm hệ 10', () => {
    expect(quizMark(2, 3)).toBe(6.7);
    expect(quizMark(0, 0)).toBe(0);
  });
});

describe('schema phòng kiểm tra', () => {
  it('lấy mã từ link, gộp khoảng trắng trong tên, chặn kỹ năng trùng', () => {
    expect(readQuizCode('https://x.vn/quiz/abc234')).toBe('ABC234');
    expect(readQuizCode('ABC234')).toBe('ABC234');
    expect(joinQuizSchema.parse({ name: '  Minh   Anh ' }).name).toBe('Minh Anh');
    const room = {
      setId: 's',
      title: 'T',
      questionCount: 5,
      timeLimitMinutes: null,
      showAnswers: true,
    };
    expect(createQuizRoomSchema.safeParse({ ...room, skills: ['MCQ', 'MCQ'] }).success).toBe(false);
    expect(createQuizRoomSchema.safeParse({ ...room, skills: [] }).success).toBe(false);
  });
});
