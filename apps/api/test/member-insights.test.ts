import { describe, expect, it } from 'vitest';
import {
  buildMemberInsights,
  type InsightInput,
} from '../src/modules/classes/class-results.service';

const NOW = new Date('2026-12-11T05:00:00.000Z'); // 12:00 giờ Việt Nam
const card = (id: string, progress?: InsightInput['cards'][number]['progress'][number]) => ({
  id,
  term: id,
  definition: `nghĩa ${id}`,
  progress: progress ? [progress] : [],
});
const submission = (assignmentId: string, day: number, score: number | null) => ({
  assignmentId,
  submittedAt: new Date(Date.UTC(2026, 11, day)),
  score,
  late: false,
  assignment: { set: { title: `Bộ ${assignmentId}` } },
});

describe('hồ sơ học sinh (issue #496)', () => {
  it('chia thẻ thành đã thuộc, đang học, hay sai, chưa học', () => {
    const result = buildMemberInsights(
      {
        cards: [
          card('a', { interval: 8, lapses: 0, lastResult: true }),
          card('b', { interval: 2, lapses: 0, lastResult: true }),
          card('c', { interval: 1, lapses: 3, lastResult: true }),
          card('d', { interval: 1, lapses: 1, lastResult: false }),
          card('e'),
        ],
        attempts: [],
        lastStudiedAt: null,
        submissions: [],
      },
      NOW,
    );

    expect(result.words).toEqual({ total: 5, mastered: 1, learning: 1, hard: 2, notStarted: 1 });
    expect(result.hardWords.map(({ cardId }) => cardId)).toEqual(['c', 'd']);
  });

  it('đếm ngày học, câu trả lời và phút (mỗi câu tối đa 1 phút) theo giờ Việt Nam', () => {
    const result = buildMemberInsights(
      {
        cards: [],
        attempts: [
          { createdAt: new Date('2026-12-11T01:00:00.000Z'), timeMs: 30_000 },
          { createdAt: new Date('2026-12-10T18:00:00.000Z'), timeMs: 300_000 },
          { createdAt: new Date('2026-12-08T03:00:00.000Z'), timeMs: 30_000 },
        ],
        lastStudiedAt: new Date('2026-12-11T01:00:00.000Z'),
        submissions: [],
      },
      NOW,
    );

    expect(result.activity.days).toHaveLength(7);
    expect(result.activity.days.at(-1)).toEqual({ day: '2026-12-11', answers: 2 });
    expect(result.activity.days[0]?.day).toBe('2026-12-05');
    expect(result.activity).toMatchObject({ activeDays: 2, answers: 3, minutes: 2 });
    expect(result.activity.lastStudiedAt).toBe('2026-12-11T01:00:00.000Z');
  });

  it('khoảng 30 ngày trả đủ 30 ngày, cũ nhất trước (issue #501)', () => {
    const result = buildMemberInsights(
      {
        cards: [],
        attempts: [{ createdAt: new Date('2026-11-12T03:00:00.000Z'), timeMs: 10_000 }],
        lastStudiedAt: null,
        submissions: [],
      },
      NOW,
      30,
    );
    expect(result.activity.days).toHaveLength(30);
    expect(result.activity.days[0]).toEqual({ day: '2026-11-12', answers: 1 });
    expect(result.activity.days.at(-1)?.day).toBe('2026-12-11');
    expect(result.activity.activeDays).toBe(1);
  });

  it('điểm bài nộp xếp cũ trước, bỏ bài không chấm điểm', () => {
    const result = buildMemberInsights(
      {
        cards: [],
        attempts: [],
        lastStudiedAt: null,
        submissions: [submission('a3', 9, 40), submission('a2', 5, null), submission('a1', 1, 90)],
      },
      NOW,
    );

    expect(result.scores.map(({ assignmentId, score }) => [assignmentId, score])).toEqual([
      ['a1', 90],
      ['a3', 40],
    ]);
  });
});
