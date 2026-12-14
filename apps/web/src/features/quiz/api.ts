import {
  myQuizResultDetailResponseSchema,
  myQuizResultListSchema,
  quizEntryListSchema,
  quizInviteResponseSchema,
  quizPaperResponseSchema,
  quizResultResponseSchema,
  quizRoomDetailResponseSchema,
  quizRoomListSchema,
  setOptionListResponseSchema,
  type CreateQuizRoomInput,
  type JoinQuizInput,
  type MyQuizResultDetail,
  type MyQuizResultList,
  type QuizEntry,
  type QuizInvite,
  type QuizPaper,
  type QuizResult,
  type QuizRoomDetail,
  type QuizRoomList,
  type SetOption,
  type SubmitQuizInput,
} from '@vocab/shared';
import { accessToken, http, HttpError } from '@/lib/http';
import { hasSessionMarker } from '@/lib/session-marker';

export const QUIZ_PAGE_SIZE = 20;

export const quizKeys = {
  all: ['quiz-rooms'] as const,
  list: (page: number) => ['quiz-rooms', 'list', page] as const,
  detail: (id: string) => ['quiz-rooms', 'detail', id] as const,
  entries: (id: string) => ['quiz-rooms', 'entries', id] as const,
  mySets: ['quiz-rooms', 'my-sets'] as const,
  myResults: (page: number, limit: number) => ['quiz-results', 'list', page, limit] as const,
  myResult: (id: string) => ['quiz-results', 'detail', id] as const,
  /** Hỏi lại kết quả của bài trên máy này, vì đáp án có thể vừa được mở. */
  review: (entryId: string) => ['quiz-results', 'review', entryId] as const,
  invite: (code: string) => ['quiz-invite', code] as const,
};

const roomPath = (id: string) => `/quiz-rooms/${encodeURIComponent(id)}`;

export async function listQuizRooms(page: number): Promise<QuizRoomList> {
  return quizRoomListSchema.parse(await http(`/quiz-rooms?page=${page}&limit=${QUIZ_PAGE_SIZE}`));
}

export async function createQuizRoom(dto: CreateQuizRoomInput): Promise<QuizRoomDetail> {
  const body = await http('/quiz-rooms', { method: 'POST', body: JSON.stringify(dto) });
  return quizRoomDetailResponseSchema.parse(body).data;
}

export async function getQuizRoom(id: string): Promise<QuizRoomDetail> {
  return quizRoomDetailResponseSchema.parse(await http(roomPath(id))).data;
}

/** Một phòng tối đa `QUIZ_MAX_ENTRIES` em nên lấy đủ trong một trang. */
export async function listQuizEntries(id: string): Promise<QuizEntry[]> {
  return quizEntryListSchema.parse(await http(`${roomPath(id)}/entries`)).data;
}

export async function setQuizRoomOpen(id: string, open: boolean): Promise<QuizRoomDetail> {
  const body = await http(roomPath(id), { method: 'PATCH', body: JSON.stringify({ open }) });
  return quizRoomDetailResponseSchema.parse(body).data;
}

export async function deleteQuizRoom(id: string): Promise<void> {
  await http(roomPath(id), { method: 'DELETE' });
}

export async function deleteQuizEntry(id: string, entryId: string): Promise<void> {
  await http(`${roomPath(id)}/entries/${encodeURIComponent(entryId)}`, { method: 'DELETE' });
}

export async function listMySetsForQuiz(): Promise<SetOption[]> {
  return setOptionListResponseSchema.parse(await http('/sets/options')).data;
}

export async function listMyQuizResults(page: number, limit: number): Promise<MyQuizResultList> {
  return myQuizResultListSchema.parse(await http(`/quiz-results?page=${page}&limit=${limit}`));
}

export async function getMyQuizResult(id: string): Promise<MyQuizResultDetail> {
  const body = await http(`/quiz-results/${encodeURIComponent(id)}`);
  return myQuizResultDetailResponseSchema.parse(body).data;
}

/** Ba route của học sinh dùng được khi chưa đăng nhập. */
export async function getQuizInvite(code: string): Promise<QuizInvite> {
  const body = await http(`/quiz/${encodeURIComponent(code)}`, { skipAuth: true });
  return quizInviteResponseSchema.parse(body).data;
}

/** `asMember` gửi kèm phiên đăng nhập nếu có, để bài được lưu vào tài khoản. */
export async function joinQuiz(
  code: string,
  dto: JoinQuizInput,
  asMember: boolean,
): Promise<QuizPaper> {
  const send = (skipAuth: boolean) =>
    http(`/quiz/${encodeURIComponent(code)}/entries`, {
      method: 'POST',
      body: JSON.stringify(dto),
      skipAuth,
    });
  let body: unknown;
  if (asMember && hasSessionMarker()) {
    // Trang công khai khôi phục phiên song song với form, bấm nhanh thì phải đợi nó xong.
    if (!(await accessToken())) await accessToken({ refresh: true });
    body = await send(false).catch((error: unknown) => {
      // Phiên hỏng không được chặn em vào làm bài.
      if (error instanceof HttpError && error.status === 401) return send(true);
      throw error;
    });
  } else {
    body = await send(true);
  }
  return quizPaperResponseSchema.parse(body).data;
}

export async function submitQuiz(entryId: string, dto: SubmitQuizInput): Promise<QuizResult> {
  const body = await http(`/quiz/entries/${encodeURIComponent(entryId)}/submit`, {
    method: 'POST',
    body: JSON.stringify(dto),
    skipAuth: true,
  });
  return quizResultResponseSchema.parse(body).data;
}
