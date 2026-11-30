import { describe, expect, it } from 'vitest';
import { levelForGrade } from './catalog';
import { publicSetQuerySchema } from './set';

describe('levelForGrade', () => {
  it.each([
    [1, 'EASY'],
    [4, 'EASY'],
    [5, 'MEDIUM'],
    [7, 'MEDIUM'],
    [8, 'HARD'],
    [12, 'HARD'],
  ])('lớp %i là %s', (grade, level) => {
    expect(levelForGrade(grade)).toBe(level);
  });
});

describe('publicSetQuerySchema', () => {
  it('đổi lớp từ chuỗi query sang số và từ chối lớp ngoài 1 đến 12', () => {
    expect(publicSetQuerySchema.parse({ grade: '6' }).grade).toBe(6);
    expect(publicSetQuerySchema.safeParse({ grade: '13' }).success).toBe(false);
    expect(publicSetQuerySchema.safeParse({ grade: 'abc' }).success).toBe(false);
  });
});
