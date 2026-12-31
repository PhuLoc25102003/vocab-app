import { SEARCH_DEBOUNCE_MS } from '@vocab/shared';
import { useEffect, useRef, useState } from 'react';

/**
 * Ô tìm tự gửi sau khi ngừng gõ, Enter thì gửi ngay. `value` là từ khoá đang áp dụng (thường lấy từ
 * URL) nên chỉ đổi khi trang mới tới, có thể chậm hơn thời gian chờ.
 */
export function useDebouncedSearch(value: string, onSearch?: (value: string) => void) {
  const [prevValue, setPrevValue] = useState(value);
  const [draft, setDraft] = useState(value);
  // Từ khoá đã gửi mà `value` chưa đổi theo. Gửi lại lần nữa sẽ kéo người dùng về trang tìm khi họ
  // vừa bấm sang trang khác.
  const sent = useRef<string | null>(null);

  if (value !== prevValue) {
    setPrevValue(value);
    // Kết quả tìm của chính chữ đang gõ thì giữ nguyên ô (cả dấu cách cuối vừa gõ),
    // chỉ ghi đè khi giá trị đổi từ nơi khác như đổi tab hay xoá bộ lọc.
    if (draft.trim() !== value) setDraft(value);
  }

  useEffect(() => {
    const trimmed = draft.trim();
    if (trimmed === value) {
      sent.current = null;
      return;
    }
    if (!onSearch) return;
    const timer = setTimeout(() => {
      if (sent.current === trimmed) return;
      sent.current = trimmed;
      onSearch(trimmed);
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [draft, value, onSearch]);

  const submit = () => {
    const trimmed = draft.trim();
    sent.current = trimmed;
    onSearch?.(trimmed);
  };

  return { draft, setDraft, submit };
}
