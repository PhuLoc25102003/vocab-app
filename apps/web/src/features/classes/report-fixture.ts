import type { ClassReport } from '@vocab/shared';

/** Báo cáo mẫu cho test: An chăm, Bình bỏ lỡ bài và 7 ngày không học. */
export const reportFixture: ClassReport = {
  className: 'Lớp 6A',
  teacherName: 'Cô Lan',
  days: 7,
  from: '2026-12-05',
  to: '2026-12-11',
  wordTotal: 40,
  assignments: [
    { id: 'a1', setTitle: 'Unit 1', dueAt: '2026-12-06T16:59:00.000Z' },
    { id: 'a2', setTitle: 'Unit 2', dueAt: '2026-12-10T16:59:00.000Z' },
  ],
  students: [
    {
      userId: 'u1',
      displayName: 'Nguyễn An',
      joinedAt: '2026-11-01T00:00:00.000Z',
      lastStudiedAt: '2026-12-11T01:00:00.000Z',
      cells: [
        { assignmentId: 'a1', status: 'submitted', score: 90 },
        { assignmentId: 'a2', status: 'submitted', score: 70 },
      ],
      activity: [5, 8, 0, 12, 4, 9, 6],
      minutes: 30,
      masteredWords: 22,
    },
    {
      userId: 'u2',
      displayName: 'Trần Bình',
      joinedAt: '2026-11-01T00:00:00.000Z',
      lastStudiedAt: null,
      cells: [
        { assignmentId: 'a1', status: 'missed', score: null },
        { assignmentId: 'a2', status: 'missed', score: null },
      ],
      activity: [0, 0, 0, 0, 0, 0, 0],
      minutes: 0,
      masteredWords: 0,
    },
  ],
};
