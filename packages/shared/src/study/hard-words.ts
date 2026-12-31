import { MASTERED_INTERVAL_DAYS } from './stats';

/** Quy tắc "Từ hay sai" dùng chung cho API và giao diện. */
export const HARD_WORD_RULES = {
  /** Sai từ chừng này lần trở lên mà chưa thuộc thì vẫn tính là hay sai. */
  minLapses: 2,
  /** Số từ tối đa trong một phiên ôn từ hay sai, ưu tiên từ sai nhiều nhất. */
  sessionMax: 30,
  /** Số từ xem trước của mỗi bộ. */
  previewSize: 3,
} as const;

/**
 * Từ hay sai: lần trả lời gần nhất sai, hoặc đã sai nhiều lần mà khoảng ôn chưa tới mức thuộc.
 * Từ rời danh sách khi trả lời đúng và (nếu sai nhiều lần) đã ôn đủ để thuộc.
 */
export function isHardWord(progress: {
  lastResult: boolean | null;
  lapses: number;
  interval: number;
}): boolean {
  return (
    progress.lastResult === false ||
    (progress.lapses >= HARD_WORD_RULES.minLapses && progress.interval < MASTERED_INTERVAL_DAYS)
  );
}
