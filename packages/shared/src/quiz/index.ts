import type { QuizEntry, QuizQuestion, QuizSkill } from '../schemas/quiz';
import { gradeText, normalizeAnswer } from '../study/grading';
import { makeCloze } from '../study/modes/cloze';
import { getMode } from '../study/registry';
import type { StudyCard } from '../study/types';

export function shuffled<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    [result[index], result[other]] = [result[other]!, result[index]!];
  }
  return result;
}

/** Thẻ hỏi được kỹ năng nào: Điền từ cần câu ví dụ chứa từ, trắc nghiệm cần hai nghĩa khác nhau. */
export function canAskSkill(card: StudyCard, skill: QuizSkill, distinctDefinitions: number) {
  if (skill === 'CLOZE') return Boolean(card.example && makeCloze(card.example, card.term));
  if (skill === 'MCQ') return distinctDefinitions >= 2;
  return true;
}

/**
 * Dựng đề cho cả phòng: chọn ngẫu nhiên thẻ, mỗi thẻ một câu, chia đều kỹ năng đã chọn. Điền từ xét
 * trước vì ít thẻ có câu ví dụ; thẻ không hợp kỹ năng nào thì bỏ qua.
 */
export function buildQuizQuestions(
  cards: StudyCard[],
  {
    skills,
    count,
    random = Math.random,
  }: {
    skills: readonly QuizSkill[];
    count: number;
    random?: () => number;
  },
): QuizQuestion[] {
  const distinct = new Set(cards.map(({ definition }) => normalizeAnswer(definition))).size;
  const ordered = [...skills].sort((a, b) => Number(b === 'CLOZE') - Number(a === 'CLOZE'));
  const used = new Map<QuizSkill, number>();
  const picked: { card: StudyCard; skill: QuizSkill }[] = [];
  for (const card of shuffled(cards, random)) {
    if (picked.length >= count) break;
    const eligible = ordered.filter((skill) => canAskSkill(card, skill, distinct));
    const skill = eligible.reduce<QuizSkill | null>(
      (best, next) =>
        best === null || (used.get(next) ?? 0) < (used.get(best) ?? 0) ? next : best,
      null,
    );
    if (!skill) continue;
    used.set(skill, (used.get(skill) ?? 0) + 1);
    picked.push({ card, skill });
  }

  const choices = new Map(
    skills.includes('MCQ')
      ? getMode('MCQ')
          .buildQuestions(cards, { random })
          .map((question) => [question.cardId, question.choices])
      : [],
  );
  return picked.map(({ card, skill }) => {
    const [question] = getMode(skill).buildQuestions([card], { random });
    const { prompt, expected, hint, imageUrl } = question!;
    return {
      id: card.id,
      skill,
      prompt,
      expected,
      term: card.term,
      ...(skill === 'MCQ' ? { choices: choices.get(card.id) ?? [expected] } : {}),
      ...(hint ? { hint } : {}),
      ...(imageUrl ? { imageUrl } : {}),
    };
  });
}

/** Chấm cả đề. Câu không gửi đáp án tính là bỏ trống, đáp án lạ bị bỏ qua. */
export function gradeQuiz(
  questions: readonly QuizQuestion[],
  answers: readonly { questionId: string; value: string }[],
) {
  const values = new Map(answers.map(({ questionId, value }) => [questionId, value]));
  const graded = questions.map(({ id, expected }) => {
    const value = values.get(id) ?? '';
    return { questionId: id, value, isCorrect: gradeText(expected, value).isCorrect };
  });
  return { graded, correct: graded.filter(({ isCorrect }) => isCorrect).length };
}

export interface QuizStats {
  submitted: number;
  /** Phần trăm đúng trung bình, `null` khi chưa ai nộp. */
  average: number | null;
  skills: { skill: QuizSkill; questionCount: number; correctRate: number }[];
  /** Mọi câu, nhiều em sai nhất lên đầu. */
  words: { question: QuizQuestion; wrong: number; correctRate: number }[];
}

const percent = (part: number, whole: number) => (whole ? Math.round((part * 100) / whole) : 0);

/** Thống kê phòng từ các bài đã nộp: điểm trung bình, kỹ năng nào yếu, từ nào nhiều em sai. */
export function quizStats(
  questions: readonly QuizQuestion[],
  entries: readonly Pick<QuizEntry, 'submittedAt' | 'correct' | 'answers'>[],
): QuizStats {
  const done = entries.filter(({ submittedAt }) => submittedAt !== null);
  const wrongById = new Map<string, number>();
  for (const { answers } of done) {
    for (const { questionId, isCorrect } of answers) {
      if (!isCorrect) wrongById.set(questionId, (wrongById.get(questionId) ?? 0) + 1);
    }
  }
  const skills = [...new Set(questions.map(({ skill }) => skill))].map((skill) => {
    const own = questions.filter((question) => question.skill === skill);
    const wrong = own.reduce((sum, { id }) => sum + (wrongById.get(id) ?? 0), 0);
    const asked = own.length * done.length;
    return { skill, questionCount: own.length, correctRate: percent(asked - wrong, asked) };
  });
  const words = questions
    .map((question) => {
      const wrong = wrongById.get(question.id) ?? 0;
      return { question, wrong, correctRate: percent(done.length - wrong, done.length) };
    })
    .sort((a, b) => b.wrong - a.wrong);
  return {
    submitted: done.length,
    average: done.length
      ? percent(
          done.reduce((sum, { correct }) => sum + correct, 0),
          done.length * questions.length,
        )
      : null,
    skills,
    words,
  };
}

/** Điểm hệ 10, một chữ số thập phân, cách giáo viên Việt Nam ghi điểm. */
export function quizMark(correct: number, total: number): number {
  return total ? Math.round((correct * 100) / total) / 10 : 0;
}
