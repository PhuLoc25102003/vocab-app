import { describe, expect, it } from 'vitest';
import { legacyStatus, mustDo } from '../src/modules/classes/assignment-rules';
import { averageOf } from '../src/modules/classes/class-results.service';

const day = (n: number) => new Date(Date.UTC(2026, 11, n));

describe('quy tắc bài giao (issue #496)', () => {
  it('phải làm bài không hạn, bài hạn sau lúc vào lớp, và bài đã nộp', () => {
    expect(mustDo(day(10), null, false)).toBe(true);
    expect(mustDo(day(10), day(12), false)).toBe(true);
    expect(mustDo(day(10), day(10), false)).toBe(true);
    expect(mustDo(day(10), day(5), false)).toBe(false);
    expect(mustDo(day(10), day(5), true)).toBe(true);
  });

  it('trạng thái cũ suy ra từ trạng thái bài nộp', () => {
    expect(legacyStatus('submitted')).toBe('done');
    expect(legacyStatus('late')).toBe('done');
    expect(legacyStatus('missed')).toBe('overdue');
    expect(legacyStatus('in_progress')).toBe('pending');
    expect(legacyStatus('todo')).toBe('pending');
  });

  it('điểm trung bình bỏ qua bài không chấm điểm, làm tròn một chữ số', () => {
    expect(averageOf([90, 70, null, 50])).toBe(70);
    expect(averageOf([90, 95, 88])).toBe(91);
    expect(averageOf([70, 60, 40])).toBe(56.7);
    expect(averageOf([null])).toBeNull();
    expect(averageOf([])).toBeNull();
  });
});
