import {
  MAX_GRADE,
  MIN_GRADE,
  SET_CATEGORIES,
  SET_TOPICS,
  type SetCategory,
  type SetTopic,
} from '@vocab/shared';
import type { Route } from 'next';
import { toPage } from './my-sets';
import { QUERY_FIELD, toQuery } from './set-search-form';

export const DEFAULT_SORT = '-updatedAt';
export const SERIES_SORT = 'seriesOrder';
export const SORT_OPTIONS = [
  { value: DEFAULT_SORT, label: 'mine.sortUpdated' },
  { value: '-createdAt', label: 'mine.sortCreated' },
  { value: 'title', label: 'mine.sortTitle' },
  { value: '-cardCount', label: 'explore.sortCards' },
] as const;

/** Trạng thái trang Khám phá, đọc từ URL để bấm Quay lại hay chia sẻ link vẫn đúng. */
export interface ExploreParams {
  q: string;
  sort: string;
  page: number;
  grade?: number;
  topic?: SetTopic;
  category?: SetCategory;
  /** Đang mở một sách: tên sách và chủ của sách. */
  series?: string;
  owner?: string;
}

const pick = <T extends string>(options: readonly T[], value: string | null): T | undefined =>
  options.includes(value as T) ? (value as T) : undefined;

function toGrade(value: string | null): number | undefined {
  const grade = Number(value);
  return Number.isInteger(grade) && grade >= MIN_GRADE && grade <= MAX_GRADE ? grade : undefined;
}

export function readExploreParams(search: URLSearchParams): ExploreParams {
  const sort = search.get('sort');
  const series = search.get('series')?.trim() || undefined;
  const owner = search.get('owner')?.trim() || undefined;
  return {
    q: toQuery(search.get(QUERY_FIELD)),
    sort: SORT_OPTIONS.some((option) => option.value === sort) ? (sort as string) : DEFAULT_SORT,
    page: toPage(search.get('page')),
    grade: toGrade(search.get('grade')),
    topic: pick(SET_TOPICS, search.get('topic')),
    category: pick(SET_CATEGORIES, search.get('category')),
    ...(series && owner ? { series, owner } : {}),
  };
}

/** Có lọc hoặc tìm kiếm: ẩn các mục gợi ý, chỉ hiện kết quả. */
export function isFiltered({ q, grade, topic, category, series }: ExploreParams): boolean {
  return Boolean(q || grade || topic || category || series);
}

/** Đổi một phần trạng thái; đổi lọc thì về trang 1. */
export function exploreHref(list: string, current: ExploreParams, change: Partial<ExploreParams>) {
  const next = { ...current, page: 1, ...change };
  const params = new URLSearchParams();
  if (next.q) params.set(QUERY_FIELD, next.q);
  if (next.grade) params.set('grade', String(next.grade));
  if (next.topic) params.set('topic', next.topic);
  if (next.category) params.set('category', next.category);
  if (next.series && next.owner) {
    params.set('series', next.series);
    params.set('owner', next.owner);
  }
  if (next.sort && next.sort !== DEFAULT_SORT) params.set('sort', next.sort);
  if (next.page > 1) params.set('page', String(next.page));
  const query = params.toString();
  return (query ? `${list}?${query}` : list) as Route;
}

export const CLEARED: Partial<ExploreParams> = {
  q: '',
  grade: undefined,
  topic: undefined,
  category: undefined,
  series: undefined,
  owner: undefined,
};
