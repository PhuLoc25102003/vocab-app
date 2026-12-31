import type { PublicSeriesParams, PublicSetListParams, SetListParams } from './api';

export const setKeys = {
  all: ['sets'] as const,
  mineLists: ['sets', 'mine'] as const,
  mine: (params: SetListParams) => ['sets', 'mine', params] as const,
  publicList: (params: PublicSetListParams) => ['sets', 'public', params] as const,
  publicSeries: (params: PublicSeriesParams) => ['sets', 'public-series', params] as const,
  detail: (id: string) => ['sets', 'detail', id] as const,
  editor: (id: string) => ['sets', 'editor', id] as const,
  learners: (id: string) => ['sets', 'learners', id] as const,
  teacherInvite: (id: string) => ['sets', 'teacher-invite', id] as const,
  aiConfig: ['ai', 'config'] as const,
};
