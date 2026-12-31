import type { StudyMode } from '@vocab/shared';

export const studyKeys = {
  assignment: (assignmentId: string) => ['study', 'assignment', assignmentId] as const,
  dueLists: ['study', 'due'] as const,
  due: (page: number) => ['study', 'due', page] as const,
  /** Nằm dưới `dueLists` để học xong một phiên thì danh sách từ hay sai cũng tải lại. */
  hard: (page: number) => ['study', 'due', 'hard', page] as const,
  session: (setId: string, mode: StudyMode, dueOnly: boolean, assignmentId?: string) =>
    ['study', 'session', setId, mode, dueOnly, assignmentId ?? null] as const,
};
