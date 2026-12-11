import type { ClassReport, ClassReportStudent } from '../schemas/class-report';

/** Số ngày không học liền nhau tính tới hôm nay thì cần chú ý. */
export const REPORT_IDLE_DAYS = 7;

export type AttentionReason =
  | { kind: 'missed'; missed: number; due: number }
  | { kind: 'lowDays'; activeDays: number; eligibleDays: number; median: number }
  | { kind: 'idle'; days: number };

export interface StudentSummary {
  student: ClassReportStudent;
  /** Ngày trong khoảng em đã ở trong lớp. */
  eligibleDays: number;
  activeDays: number;
  answers: number;
  /** Bài em phải làm và đã tới hạn hoặc đã nộp. */
  due: number;
  submitted: number;
  late: number;
  missed: number;
  /** Bài chưa tới hạn, chưa nộp. */
  pending: number;
  averageScore: number | null;
  attention: AttentionReason[];
}

export interface ClassReportSummary {
  students: StudentSummary[];
  /** Trung vị lớp, không dùng trung bình để vài em rất chăm không kéo lệch. */
  medianActiveDays: number;
  medianAnswers: number;
  medianMastered: number;
  /** Phần trăm bài đã nộp trên bài đã tới hạn của cả lớp; `null` khi chưa có bài nào tới hạn. */
  handInRate: number | null;
  attentionCount: number;
}

export function median(values: readonly number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid]! : Math.round((sorted[mid - 1]! + sorted[mid]!) / 2);
}

function countIdleTail(activity: readonly (number | null)[]): number {
  let idle = 0;
  for (let index = activity.length - 1; index >= 0; index -= 1) {
    const value = activity[index];
    if (value === null || value === undefined || value > 0) break;
    idle += 1;
  }
  return idle;
}

/**
 * Tóm tắt báo cáo lớp. Cần chú ý khi em bỏ lỡ ít nhất 1 bài, hoặc số ngày học dưới một nửa trung
 * vị lớp, hoặc `REPORT_IDLE_DAYS` ngày gần nhất không học. Chỉ tính những ngày em đã ở trong lớp,
 * nên em mới vào không bị đánh dấu oan. Em cần chú ý đứng trước, rồi theo tên.
 */
export function summarizeClassReport(report: ClassReport): ClassReportSummary {
  const base = report.students.map((student) => {
    const eligible = student.activity.filter((value): value is number => value !== null);
    let submitted = 0;
    let late = 0;
    let missed = 0;
    let pending = 0;
    const scores: number[] = [];
    for (const cell of student.cells) {
      if (cell.status === 'submitted' || cell.status === 'late') {
        submitted += 1;
        if (cell.status === 'late') late += 1;
        if (cell.score !== null) scores.push(cell.score);
      } else if (cell.status === 'missed') missed += 1;
      else if (cell.status) pending += 1;
    }
    return {
      student,
      eligibleDays: eligible.length,
      activeDays: eligible.filter((value) => value > 0).length,
      answers: eligible.reduce((sum, value) => sum + value, 0),
      due: submitted + missed,
      submitted,
      late,
      missed,
      pending,
      averageScore: scores.length
        ? Math.round(scores.reduce((sum, value) => sum + value, 0) / scores.length)
        : null,
      attention: [] as AttentionReason[],
    };
  });

  const medianActiveDays = median(base.map(({ activeDays }) => activeDays));
  const medianAnswers = median(base.map(({ answers }) => answers));
  const medianMastered = median(base.map(({ student }) => student.masteredWords));
  for (const row of base) {
    if (row.missed > 0) row.attention.push({ kind: 'missed', missed: row.missed, due: row.due });
    // So trên số ngày em đã ở trong lớp, để em mới vào được so công bằng.
    const expected = (medianActiveDays * row.eligibleDays) / report.days;
    // Em vào lớp quá ít ngày (lớp chưa học tới 1 ngày trong khoảng đó) thì chưa đủ để so.
    if (expected >= 1 && row.activeDays < expected / 2) {
      row.attention.push({
        kind: 'lowDays',
        activeDays: row.activeDays,
        eligibleDays: row.eligibleDays,
        median: medianActiveDays,
      });
    }
    const idle = countIdleTail(row.student.activity);
    if (idle >= REPORT_IDLE_DAYS) row.attention.push({ kind: 'idle', days: idle });
  }

  const due = base.reduce((sum, row) => sum + row.due, 0);
  const handedIn = base.reduce((sum, row) => sum + row.submitted, 0);
  const students = base.sort(
    (a, b) =>
      Number(b.attention.length > 0) - Number(a.attention.length > 0) ||
      a.student.displayName.localeCompare(b.student.displayName, 'vi'),
  );
  return {
    students,
    medianActiveDays,
    medianAnswers,
    medianMastered,
    handInRate: due ? Math.round((handedIn * 100) / due) : null,
    attentionCount: students.filter(({ attention }) => attention.length > 0).length,
  };
}
