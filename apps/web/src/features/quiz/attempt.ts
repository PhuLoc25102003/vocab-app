import { quizAttemptSchema, type QuizAttempt } from '@vocab/shared';

const storageKey = (code: string) => `vocab.quiz.${code.toUpperCase()}`;

export function loadAttempt(code: string): QuizAttempt | null {
  try {
    const raw = window.localStorage.getItem(storageKey(code));
    return raw ? (quizAttemptSchema.safeParse(JSON.parse(raw)).data ?? null) : null;
  } catch {
    return null;
  }
}

export function saveAttempt(code: string, attempt: QuizAttempt | null): void {
  try {
    if (attempt) window.localStorage.setItem(storageKey(code), JSON.stringify(attempt));
    else window.localStorage.removeItem(storageKey(code));
  } catch {
    // Trình duyệt chặn lưu trữ: vẫn làm bài được, chỉ mất bài khi tải lại trang.
  }
}

/** Mili giây còn lại, `null` khi bài không giới hạn thời gian. */
export function remainingMs({ paper, startedAt }: QuizAttempt, now: number): number | null {
  return paper.timeLimitMinutes === null
    ? null
    : Math.max(0, startedAt + paper.timeLimitMinutes * 60_000 - now);
}

export function formatClock(ms: number): string {
  const seconds = Math.ceil(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}
