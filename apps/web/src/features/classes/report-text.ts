import type { AttentionReason, ClassReportSummary, StudentSummary } from '@vocab/shared';
import type { TFunction } from 'i18next';

/** Một lý do cần chú ý viết thành câu cụ thể, ví dụ "Học 2/30 ngày, lớp trung vị 18 ngày". */
export function attentionText(
  t: TFunction<'classes'>,
  reason: AttentionReason,
  days: number,
): string {
  switch (reason.kind) {
    case 'missed':
      return t('report.reason.missed', { count: reason.missed, due: reason.due });
    case 'lowDays':
      return t('report.reason.lowDays', {
        active: reason.activeDays,
        eligible: reason.eligibleDays,
        median: reason.median,
        days,
      });
    case 'idle':
      return t('report.reason.idle', { count: reason.days });
  }
}

/**
 * Câu kết luận cho báo cáo từng em, chỉ dựa trên số liệu: ngày học so với trung vị lớp, bài bỏ
 * lỡ, rồi một lời nhận xét theo mức.
 */
export function studentConclusion(
  t: TFunction<'classes'>,
  row: StudentSummary,
  summary: ClassReportSummary,
  days: number,
): string {
  const parts = [
    t('report.conclusion.days', {
      active: row.activeDays,
      eligible: row.eligibleDays,
      median: summary.medianActiveDays,
      days,
    }),
  ];
  if (row.due > 0) {
    parts.push(
      row.missed > 0
        ? t('report.conclusion.missed', { count: row.missed, due: row.due })
        : t('report.conclusion.allIn', { due: row.due }),
    );
  }
  let verdict: 'good' | 'ok' | 'attention' = 'good';
  if (row.attention.length > 0) verdict = 'attention';
  else if (row.activeDays < summary.medianActiveDays) verdict = 'ok';
  parts.push(t(`report.conclusion.${verdict}`));
  return parts.join(' ');
}
