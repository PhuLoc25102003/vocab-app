import type { Question, StudyLanguages, StudyMode, UserAnswer } from '@vocab/shared';
import dynamic from 'next/dynamic';
import type { ComponentType } from 'react';
import { Skeleton } from '@/components/ui/skeleton';

export interface StudyModeProps {
  question: Question;
  languages: StudyLanguages;
  /** Gọi đúng một lần cho mỗi câu, khi người học chuyển sang câu tiếp theo. */
  onAnswer: (answer: UserAnswer) => void;
  /** Gọi khi đáp án vừa được chấm, để không mất nếu người học rời trang trước khi đi tiếp. */
  onChecked?: (answer: UserAnswer) => void;
  /** Các câu từ câu hiện tại đến hết vòng, chỉ có ở chế độ khai báo trong `STUDY_ROUND_SIZE`. */
  round?: Question[];
  /** Đi tiếp mà không ghi đáp án, cho câu chưa gặp khi chế độ kết thúc sớm. */
  onSkip?: () => void;
  /** Phiên học đang chạy, cho chế độ cần lưu thêm (ví dụ điểm cao của Mưa từ). */
  sessionId?: string;
  setId?: string;
}

type ViewLoader = () => Promise<ComponentType<StudyModeProps>>;

/**
 * Thêm chế độ mới chỉ cần khai báo view ở đây. Mỗi chế độ là một gói JS riêng: vào học chỉ tải
 * đúng chế độ đang mở, điện thoại yếu không phải chạy code của cả 11 chế độ.
 */
const LOADERS: Record<StudyMode, ViewLoader> = {
  FLASHCARD: () => import('./flashcard/flashcard-mode').then((mod) => mod.FlashcardMode),
  LEARN: () => import('./learn/learn-mode').then((mod) => mod.LearnModeView),
  WRITE: () => import('./write/write-mode').then((mod) => mod.WriteModeView),
  DICTATION: () => import('./dictation/dictation-mode').then((mod) => mod.DictationModeView),
  MCQ: () => import('./mcq/mcq-mode').then((mod) => mod.McqModeView),
  CLOZE: () => import('./cloze/cloze-mode').then((mod) => mod.ClozeModeView),
  MATCH: () => import('./match/match-mode').then((mod) => mod.MatchModeView),
  TEST: () => import('./test/test-mode').then((mod) => mod.TestModeView),
  SPEAK: () => import('./speak/speak-mode').then((mod) => mod.SpeakModeView),
  WORD_RAIN: () => import('./word-rain/word-rain-mode').then((mod) => mod.WordRainModeView),
  SENTENCE: () => import('./sentence/sentence-mode').then((mod) => mod.SentenceModeView),
};

const lazyView = (load: ViewLoader) =>
  dynamic(load, { ssr: false, loading: () => <Skeleton className="h-64 w-full" /> });

export const STUDY_VIEWS = Object.fromEntries(
  Object.entries(LOADERS).map(([mode, load]) => [mode, lazyView(load)]),
) as Record<StudyMode, ComponentType<StudyModeProps>>;

/** Tải gói của chế độ song song với lúc tạo phiên học, để câu đầu hiện ngay. */
export function preloadStudyView(mode: StudyMode): void {
  // Lỗi mạng ở đây bỏ qua, lúc hiện câu `dynamic` sẽ tải lại.
  LOADERS[mode]().catch(() => undefined);
}
