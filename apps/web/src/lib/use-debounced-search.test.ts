import { SEARCH_DEBOUNCE_MS } from '@vocab/shared';
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useDebouncedSearch } from './use-debounced-search';

const setup = () => {
  const onSearch = vi.fn();
  const hook = renderHook(({ value }) => useDebouncedSearch(value, onSearch), {
    initialProps: { value: '' },
  });
  const type = (text: string) => act(() => hook.result.current.setDraft(text));
  const wait = () => act(() => vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS + 50));
  return { ...hook, onSearch, type, wait };
};

describe('useDebouncedSearch', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('ngừng gõ thì gửi một lần', () => {
    const { onSearch, type, wait } = setup();
    type('fa');
    type('family ');
    wait();
    expect(onSearch.mock.calls).toEqual([['family']]);
  });

  it('đã bấm Enter thì hết giờ chờ không gửi lại, dù trang kết quả chưa tới', () => {
    const { result, onSearch, type, wait } = setup();
    type('family');
    act(() => result.current.submit());
    wait();
    expect(onSearch).toHaveBeenCalledTimes(1);
  });

  it('xoá bộ lọc rồi gõ lại đúng từ khoá cũ thì vẫn tìm', () => {
    const { result, onSearch, type, wait, rerender } = setup();
    type('family');
    act(() => result.current.submit());
    rerender({ value: 'family' });
    rerender({ value: '' });
    expect(result.current.draft).toBe('');
    type('family');
    wait();
    expect(onSearch).toHaveBeenCalledTimes(2);
  });
});
