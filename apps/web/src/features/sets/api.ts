import {
  aiConfigResponseSchema,
  aiFillCardsResponseSchema,
  type AiConfig,
  type AiFillCardsInput,
  publicSeriesListSchema,
  publicSetListSchema,
  setDetailResponseSchema,
  setListSchema,
  setResponseSchema,
  type CreateSetInput,
  type PublicSeriesList,
  type PublicSetList,
  type SetCategory,
  type SetTopic,
  type ReplaceCardsDto,
  type SetDetail,
  type SetList,
  type SetSummary,
  type UpdateSetDto,
  setLearnersResponseSchema,
  setTeacherInviteResponseSchema,
  type SetLearners,
  type SetTeacherInvite,
} from '@vocab/shared';
import { http, type HttpOptions } from '@/lib/http';

export interface SetListParams {
  page: number;
  limit: number;
  q?: string;
  sort?: string;
  /** Id thư mục, hoặc `none` cho bộ chưa vào thư mục. */
  folderId?: string;
  visibility?: string;
}

/** Bộ lọc của trang Khám phá. `series` kèm `ownerId` là mở một sách. */
export interface ExploreFilters {
  grade?: number;
  topic?: SetTopic;
  category?: SetCategory;
  series?: string;
  ownerId?: string;
}

export interface PublicSetListParams extends SetListParams, ExploreFilters {
  q: string;
}

export interface PublicSeriesParams {
  page: number;
  limit: number;
  grade?: number;
}

function toSearch(params: object): URLSearchParams {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') query.set(key, String(value));
  }
  return query;
}

export async function listMySets({
  page,
  limit,
  q,
  sort,
  folderId,
  visibility,
}: SetListParams): Promise<SetList> {
  const query = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (q) {
    query.set('q', q);
  }
  if (sort) {
    query.set('sort', sort);
  }
  if (folderId) {
    query.set('folderId', folderId);
  }
  if (visibility) {
    query.set('visibility', visibility);
  }
  return setListSchema.parse(await http(`/sets?${query}`));
}

export async function listPublicSets(params: PublicSetListParams): Promise<PublicSetList> {
  const body = await http(`/sets/public?${toSearch(params)}`, { skipAuth: true });
  return publicSetListSchema.parse(body);
}

export async function listPublicSeries(params: PublicSeriesParams): Promise<PublicSeriesList> {
  const body = await http(`/sets/public/series?${toSearch(params)}`, { skipAuth: true });
  return publicSeriesListSchema.parse(body);
}

export async function getSet(id: string, options?: HttpOptions): Promise<SetDetail> {
  const body = await http(`/sets/${encodeURIComponent(id)}`, options);
  return setDetailResponseSchema.parse(body).data;
}

export async function createSet(input: CreateSetInput): Promise<SetSummary> {
  const body = await http('/sets', { method: 'POST', body: JSON.stringify(input) });
  return setResponseSchema.parse(body).data;
}

export async function updateSet(id: string, input: UpdateSetDto): Promise<SetSummary> {
  const body = await http(`/sets/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
  return setResponseSchema.parse(body).data;
}

export async function deleteSet(id: string): Promise<void> {
  await http(`/sets/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export async function duplicateSet(id: string): Promise<SetSummary> {
  const body = await http(`/sets/${encodeURIComponent(id)}/duplicate`, { method: 'POST' });
  return setResponseSchema.parse(body).data;
}

export async function replaceCards(id: string, input: ReplaceCardsDto): Promise<void> {
  await http(`/sets/${encodeURIComponent(id)}/cards`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}

/** Máy chủ có bật "Điền bằng AI" không. */
export async function getAiConfig(): Promise<AiConfig> {
  return aiConfigResponseSchema.parse(await http('/ai/config')).data;
}

/** AI soạn thẻ từ danh sách từ, cụm từ học sinh gõ. */
export async function fillCardsWithAi(input: AiFillCardsInput) {
  return aiFillCardsResponseSchema.parse(
    await http('/ai/cards', { method: 'POST', body: JSON.stringify(input) }),
  ).data;
}

/** Số người đã học bộ từ của tôi, không có tên (chỉ chủ bộ từ gọi được). */
export async function getSetLearners(id: string): Promise<SetLearners> {
  const body = await http(`/sets/${encodeURIComponent(id)}/learners`);
  return setLearnersResponseSchema.parse(body).data;
}

/** Tên giáo viên chủ bộ từ để mời vào lớp; `null` khi không cần mời. */
export async function getSetTeacherInvite(id: string): Promise<SetTeacherInvite> {
  const body = await http(`/sets/${encodeURIComponent(id)}/teacher-invite`);
  return setTeacherInviteResponseSchema.parse(body).data;
}

/** Xin vào lớp của giáo viên sở hữu bộ từ. Feature không import lẫn nhau nên khai báo ở đây. */
export async function requestToJoinTeacher(teacherId: string): Promise<void> {
  await http('/classes/join-requests', { method: 'POST', body: JSON.stringify({ teacherId }) });
}
