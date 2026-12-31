import { describe, expect, it } from 'vitest';
import { createI18n } from '@/lib/i18n/config';
import { reportFixture } from './report-fixture';
import { buildClassReportXlsx, reportFileName, slugify } from './report-xlsx';

const t = createI18n('vi').getFixedT('vi', 'classes');
const text = (cell: unknown) =>
  typeof cell === 'object' && cell !== null && 'text' in cell ? String(cell.text) : cell;

describe('buildClassReportXlsx (issue #501)', () => {
  it('có 2 sheet, dòng tiêu đề và đủ học sinh, em cần chú ý trước', () => {
    const [summary, work] = buildClassReportXlsx(reportFixture, t);
    expect(summary?.name).toBe('Tổng hợp');
    expect(work?.name).toBe('Bài tập');
    const header = summary?.rows[3]?.map(text);
    expect(header?.[0]).toBe('Học sinh');
    expect(summary?.rows[4]?.[0]).toBe('Trần Bình');
    expect(summary?.rows[4]?.[4]).toBe('0/2');
    expect(text(summary?.rows[4]?.[10])).toContain('Bỏ lỡ 2/2 bài');
    expect(summary?.rows[5]?.slice(0, 2)).toEqual(['Nguyễn An', '6/7']);
    expect(work?.rows[2]).toEqual(['Trần Bình', 'Bỏ lỡ', 'Bỏ lỡ']);
    expect(work?.rows[3]).toEqual(['Nguyễn An', 'Đã nộp · 90%', 'Đã nộp · 70%']);
  });

  it('lớp không có học sinh có dòng Chưa có dữ liệu', () => {
    const [summary] = buildClassReportXlsx({ ...reportFixture, students: [] }, t);
    expect(summary?.rows.at(-1)).toEqual(['Chưa có dữ liệu']);
  });

  it('tên file bỏ dấu, có ngày cuối khoảng', () => {
    expect(slugify('Lớp 6A – Đông')).toBe('lop-6a-dong');
    expect(reportFileName(reportFixture)).toBe('bao-cao-lop-6a-2026-12-11.xlsx');
  });
});
