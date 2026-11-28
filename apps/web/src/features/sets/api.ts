import {
  aiConfigResponseSchema,
  aiFillCardsResponseSchema,
  type AiConfig,
  type AiFillCardsInput,
  publicSetListSchema,
  setDetailResponseSchema,
  setListSchema,
  setResponseSchema,
  type CreateSetInput,
  type PublicSetList,
  type ReplaceCardsDto,
  type SetDetail,
  type SetList,
  type SetSummary,
  type UpdateSetDto,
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

export interface PublicSetListParams extends SetListParams {
  q: string;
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

export async function listPublicSets({
  page,
  limit,
  q,
  sort,
}: PublicSetListParams): Promise<PublicSetList> {
  const query = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (q) {
    query.set('q', q);
  }
  if (sort) {
    query.set('sort', sort);
  }
  return publicSetListSchema.parse(await http(`/sets/public?${query}`, { skipAuth: true }));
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
