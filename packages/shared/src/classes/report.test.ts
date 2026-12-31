import { describe, expect, it } from 'vitest';
import type { ClassReport, ClassReportStudent } from '../schemas/class-report';
import { median, summarizeClassReport } from './report';

const student = (
  name: string,
  activity: (number | null)[],
  cells: ClassReportStudent['cells'] = [],
): ClassReportStudent => ({
  userId: name,
  displayName: name,
  joinedAt: '2026-11-01T00:00:00.000Z',
  lastStudiedAt: null,
  cells,
  activity,
  minutes: 0,
  masteredWords: 0,
});
const report = (students: ClassReportStudent[], days: 7 | 30 = 7): ClassReport => ({
  className: '6A',
  teacherName: 'Cô Lan',
  days,
  from: '2026-12-05',
  to: '2026-12-11',
  wordTotal: 20,
  assignments: [],
  students,
});
const cell = (
  status: ClassReportStudent['cells'][number]['status'],
  score: number | null = null,
) => ({
  assignmentId: 'a',
  status,
  score,
});

describe('báo cáo lớp (issue #501)', () => {
  it('trung vị không bị kéo lệch bởi một em rất chăm', () => {
    expect(median([1, 2, 30])).toBe(2);
    expect(median([1, 3])).toBe(2);
    expect(median([])).toBe(0);
  });

  it('đếm nộp, trễ, bỏ lỡ, chưa tới hạn và điểm trung bình chỉ tính bài nộp', () => {
    const { students, handInRate } = summarizeClassReport(
      report([
        student(
          'An',
          [1, 1, 1, 1, 1, 1, 1],
          [cell('submitted', 80), cell('late', 60), cell('missed'), cell('todo'), cell(null)],
        ),
      ]),
    );
    expect(students[0]).toMatchObject({
      submitted: 2,
      late: 1,
      missed: 1,
      pending: 1,
      due: 3,
      averageScore: 70,
    });
    expect(handInRate).toBe(67);
  });

  it('em bỏ lỡ bài, học ít hơn nửa trung vị, hoặc 7 ngày không học thì cần chú ý và đứng trước', () => {
    const { students, attentionCount, medianActiveDays } = summarizeClassReport(
      report([
        student('Bình', [1, 1, 1, 1, 1, 1, 1]),
        student('An', [0, 0, 0, 0, 0, 0, 0]),
        student('Chi', [1, 0, 1, 1, 0, 1, 1]),
      ]),
    );
    expect(medianActiveDays).toBe(5);
    expect(attentionCount).toBe(1);
    expect(students[0]?.student.displayName).toBe('An');
    expect(students[0]?.attention.map(({ kind }) => kind)).toEqual(['lowDays', 'idle']);
    expect(students[1]?.attention).toEqual([]);
  });

  it('em mới vào lớp chỉ được tính trên những ngày đã ở lớp', () => {
    const { students } = summarizeClassReport(
      report([
        student('Cũ 1', [1, 1, 1, 1, 1, 1, 1]),
        student('Cũ 2', [1, 1, 1, 1, 1, 1, 1]),
        student('Mới', [null, null, null, null, null, 1, 0]),
      ]),
    );
    const fresh = students.find(({ student: s }) => s.displayName === 'Mới');
    expect(fresh).toMatchObject({ eligibleDays: 2, activeDays: 1, attention: [] });
  });

  it('em vào lớp quá ít ngày so với nhịp học của lớp thì chưa bị gắn học ít', () => {
    const { students } = summarizeClassReport(
      report(
        [
          student(
            'Cũ',
            Array.from({ length: 30 }, (_, i) => (i % 10 === 0 ? 1 : 0)),
          ),
          student('Mới', [...Array.from({ length: 26 }, () => null), 0, 0, 0, 0]),
        ],
        30,
      ),
    );
    expect(students.find(({ student: s }) => s.displayName === 'Mới')?.attention).toEqual([]);
  });

  it('lớp chưa có bài nào tới hạn thì tỉ lệ nộp là null', () => {
    expect(summarizeClassReport(report([student('An', [0])])).handInRate).toBeNull();
  });
});
