import {
  quizEntryListSchema,
  quizInviteResponseSchema,
  quizPaperResponseSchema,
  quizResultResponseSchema,
  quizRoomDetailResponseSchema,
  quizRoomListSchema,
  setOptionListResponseSchema,
  type CreateQuizRoomInput,
  type JoinQuizInput,
  type QuizEntry,
  type QuizInvite,
  type QuizPaper,
  type QuizResult,
  type QuizRoomDetail,
  type QuizRoomList,
  type SetOption,
  type SubmitQuizInput,
} from '@vocab/shared';
import { http } from '@/lib/http';

export const QUIZ_PAGE_SIZE = 20;

export const quizKeys = {
  all: ['quiz-rooms'] as const,
  list: (page: number) => ['quiz-rooms', 'list', page] as const,
  detail: (id: string) => ['quiz-rooms', 'detail', id] as const,
  entries: (id: string) => ['quiz-rooms', 'entries', id] as const,
  mySets: ['quiz-rooms', 'my-sets'] as const,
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

/** Ba route của học sinh không cần đăng nhập nên không gửi token. */
export async function getQuizInvite(code: string): Promise<QuizInvite> {
  const body = await http(`/quiz/${encodeURIComponent(code)}`, { skipAuth: true });
  return quizInviteResponseSchema.parse(body).data;
}

export async function joinQuiz(code: string, dto: JoinQuizInput): Promise<QuizPaper> {
  const body = await http(`/quiz/${encodeURIComponent(code)}/entries`, {
    method: 'POST',
    body: JSON.stringify(dto),
    skipAuth: true,
  });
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
