import { Injectable } from '@nestjs/common';
import { startOfStudyDay, toStudyDay, type ClassReport, type ReportRange } from '@vocab/shared';
import { ok } from '../../common/base/pagination';
import { buildClassProgress } from './class-progress.service';
import { ClassReportRepository } from './class-report.repository';

const DAY_MS = 86_400_000;
const MINUTE_MS = 60_000;

type ReportData = Awaited<ReturnType<ClassReportRepository['findReportData']>>;

/** Ghép dữ liệu thô thành báo cáo lớp; ô bài dùng chung luật với bảng tiến độ. */
export function buildClassReport(
  data: ReportData,
  days: ReportRange,
  now = new Date(),
): ClassReport {
  const since = new Date(startOfStudyDay(now).getTime() - (days - 1) * DAY_MS);
  const dayKeys = Array.from({ length: days }, (_, index) =>
    toStudyDay(new Date(since.getTime() + index * DAY_MS)),
  );
  const progress = buildClassProgress({ ...data, reminders: [] }, now);
  const cellsOf = new Map(progress.students.map((row) => [row.userId, row]));
  const perUser = new Map<string, { answers: Map<string, number>; ms: number }>();
  for (const { userId, day, answers, ms } of data.dayRows) {
    const entry = perUser.get(userId) ?? { answers: new Map<string, number>(), ms: 0 };
    entry.answers.set(day, answers);
    entry.ms += Number(ms);
    perUser.set(userId, entry);
  }
  const masteredOf = new Map(data.mastered.map(({ userId, count }) => [userId, count]));

  return {
    className: data.className,
    teacherName: data.teacherName,
    days,
    from: dayKeys[0] ?? toStudyDay(now),
    to: dayKeys.at(-1) ?? toStudyDay(now),
    wordTotal: data.wordTotal,
    assignments: progress.assignments,
    students: data.members.map((member) => {
      const joinedDay = toStudyDay(member.joinedAt);
      const entry = perUser.get(member.userId);
      const row = cellsOf.get(member.userId);
      return {
        userId: member.userId,
        displayName: member.displayName,
        joinedAt: member.joinedAt.toISOString(),
        lastStudiedAt: row?.lastStudiedAt ?? null,
        cells: row?.cells ?? [],
        activity: dayKeys.map((day) => (day < joinedDay ? null : (entry?.answers.get(day) ?? 0))),
        minutes: Math.round((entry?.ms ?? 0) / MINUTE_MS),
        masteredWords: masteredOf.get(member.userId) ?? 0,
      };
    }),
  };
}

@Injectable()
export class ClassReportService {
  constructor(private readonly reports: ClassReportRepository) {}

  async get(classId: string, days: ReportRange, now = new Date()) {
    const since = new Date(startOfStudyDay(now).getTime() - (days - 1) * DAY_MS);
    return ok(buildClassReport(await this.reports.findReportData(classId, since), days, now));
  }
}
