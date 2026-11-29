import { describe, expect, it } from 'vitest';
import { matchesSearch, normalizeSearch } from './search';

describe('normalizeSearch', () => {
  it('bỏ dấu, đ thành d, chữ thường, gộp khoảng trắng', () => {
    expect(normalizeSearch('  Lớp   6 Đặng  ')).toBe('lop 6 dang');
    expect(normalizeSearch('TIẾNG VIỆT')).toBe('tieng viet');
  });

  it('gõ không dấu hay có dấu đều khớp', () => {
    expect(matchesSearch('Lớp 6', 'lop 6')).toBe(true);
    expect(matchesSearch('Lớp 6', 'lớp')).toBe(true);
    expect(matchesSearch('Lớp 6', 'lop 7')).toBe(false);
  });
});
