'use client';

import type { StudyMode } from '@vocab/shared';
import { useCallback, useSyncExternalStore } from 'react';
import { parseModeList, saveReviewModes } from '../review-chain';

const MODES_KEY = 'vocab.review-modes';
const CHANGE_EVENT = 'vocab:review-modes';
const DEFAULT: StudyMode[] = ['FLASHCARD'];

function subscribe(onChange: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(MODES_KEY);
  } catch {
    return null;
  }
}

/**
 * Chế độ ôn đã chọn ở trang Ôn hôm nay, dùng chung cho thẻ đến hạn và Từ hay sai: đổi ở một nơi
 * thì nơi kia cập nhật theo. Lưu trên thiết bị; máy chủ và lần hiện đầu dùng Flashcard.
 */
export function useReviewModes(): [StudyMode[], (modes: StudyMode[]) => void] {
  const raw = useSyncExternalStore(subscribe, readRaw, () => null);
  const parsed = parseModeList(raw);
  const modes = parsed.length ? parsed : DEFAULT;
  const setModes = useCallback((next: StudyMode[]) => {
    saveReviewModes(next);
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, []);
  return [modes, setModes];
}
