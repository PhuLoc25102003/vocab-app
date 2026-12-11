import { summarizeClassReport, type ClassReport } from '@vocab/shared';
import type { TFunction } from 'i18next';
import type { XlsxCell, XlsxSheet } from '@/lib/xlsx';
import { attentionText } from './report-text';

const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

/** Bỏ dấu và ký tự lạ để làm tên file, ví dụ "Lớp 6A" thành "lop-6a". */
export function slugify(value: string): string {
  return (
    value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'lop'
  );
}

export const reportFileName = (report: ClassReport) =>
  `bao-cao-${slugify(report.className)}-${report.to}.xlsx`;

/**
 * Hai sheet cùng số liệu với bản in: "Tổng hợp" mỗi em một dòng (em cần chú ý trước) và "Bài tập"
 * học sinh × bài, ô là trạng thái kèm điểm.
 */
export function buildClassReportXlsx(report: ClassReport, t: TFunction<'classes'>): XlsxSheet[] {
  const summary = summarizeClassReport(report);
  const header = (text: string): XlsxCell => ({ text, style: 'header' });
  const title: XlsxCell[] = [
    {
      text: t('report.xlsxTitle', { name: report.className, from: report.from, to: report.to }),
      style: 'title',
    },
  ];
  const overview: XlsxCell[][] = [
    title,
    [
      t('report.kpi.handIn'),
      summary.handInRate === null ? '' : `${summary.handInRate}%`,
      t('report.kpi.medianDays'),
      `${summary.medianActiveDays}/${report.days}`,
      t('report.kpi.attention'),
      summary.attentionCount,
    ],
    [],
    [
      header(t('report.col.student')),
      header(t('report.col.activeDays')),
      header(t('report.col.answers')),
      header(t('report.col.minutes')),
      header(t('report.col.handedIn')),
      header(t('report.col.late')),
      header(t('report.col.missed')),
      header(t('report.col.mastered')),
      header(t('report.col.average')),
      header(t('report.col.lastStudied')),
      header(t('report.col.attention')),
    ],
  ];
  if (summary.students.length === 0) overview.push([t('report.noData')]);
  for (const row of summary.students) {
    overview.push([
      row.student.displayName,
      `${row.activeDays}/${row.eligibleDays}`,
      row.answers,
      row.student.minutes,
      `${row.submitted}/${row.due}`,
      row.late,
      row.missed,
      `${row.student.masteredWords}/${report.wordTotal}`,
      row.averageScore,
      row.student.lastStudiedAt?.slice(0, 10) ?? '',
      {
        text: row.attention.map((reason) => attentionText(t, reason, report.days)).join('; '),
        style: 'wrap',
      },
    ]);
  }

  const work: XlsxCell[][] = [
    title,
    [
      header(t('report.col.student')),
      ...report.assignments.map((assignment) =>
        header(
          assignment.dueAt
            ? `${assignment.setTitle} (${assignment.dueAt.slice(0, 10)})`
            : assignment.setTitle,
        ),
      ),
    ],
  ];
  if (report.assignments.length === 0) work.push([t('report.noAssignments')]);
  else {
    for (const row of summary.students) {
      work.push([
        row.student.displayName,
        ...row.student.cells.map((cell) =>
          cell.status === null
            ? '—'
            : `${t(`progress.${cell.status}`)}${cell.score === null ? '' : ` · ${cell.score}%`}`,
        ),
      ]);
    }
  }

  return [
    {
      name: t('report.sheetSummary'),
      rows: overview,
      widths: [24, 12, 10, 10, 12, 8, 8, 12, 12, 14, 48],
      freezeFirstRow: false,
    },
    {
      name: t('report.sheetWork'),
      rows: work,
      widths: [24, ...report.assignments.map(() => 22)],
    },
  ];
}

/** Dựng và tải file Excel; phần dựng XLSX chỉ tải khi bấm. */
export async function downloadClassReport(
  report: ClassReport,
  t: TFunction<'classes'>,
): Promise<void> {
  const { buildXlsx } = await import('@/lib/xlsx');
  const blob = new Blob([buildXlsx(buildClassReportXlsx(report, t)) as BlobPart], {
    type: XLSX_MIME,
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = reportFileName(report);
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
