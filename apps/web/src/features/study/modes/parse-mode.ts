import { studyModeSchema, type StudyMode } from '@vocab/shared';

/**
 * Đường dẫn dùng chữ thường, ví dụ `/study/flashcard`. Không import `views`: trang server import nó
 * thì Next gộp code của mọi chế độ vào gói của trang.
 */
export function parseStudyMode(value: string): StudyMode | null {
  const mode = studyModeSchema.safeParse(value.toUpperCase());
  return mode.success ? mode.data : null;
}
