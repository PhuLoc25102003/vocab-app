import { renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useSpeechInput } from './use-speech-input';

/** Bộ nhận dạng giả: mỗi lần nghe lấy một kết quả trong hàng đợi, hết hàng thì treo. */
function installRecognizer(outcomes: (string[] | string)[]) {
  class FakeRecognition {
    lang = '';
    maxAlternatives = 1;
    interimResults = false;
    onresult: ((event: { results: { transcript: string }[][] }) => void) | null = null;
    onerror: ((event: { error: string }) => void) | null = null;
    onend: (() => void) | null = null;
    start() {
      const outcome = outcomes.shift();
      if (outcome === undefined) return;
      queueMicrotask(() => {
        if (typeof outcome === 'string') {
          this.onerror?.({ error: outcome });
        } else {
          this.onresult?.({ results: [outcome.map((transcript) => ({ transcript }))] });
        }
      });
    }
    stop() {}
    abort() {}
  }
  vi.stubGlobal('webkitSpeechRecognition', FakeRecognition);
}

function setup() {
  const onTranscripts = vi.fn();
  const hook = renderHook(() => useSpeechInput({ active: true, lang: 'en', onTranscripts }));
  return { onTranscripts, ...hook };
}

describe('useSpeechInput', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('lỗi tạm thì nghe lại, không tắt micro cả ván', async () => {
    installRecognizer(['network', 'no-speech', ['apple']]);
    const { onTranscripts, result, unmount } = setup();

    await waitFor(() => expect(onTranscripts).toHaveBeenCalledWith(['apple']), { timeout: 3000 });
    // `heard` cập nhật ở lần render sau, máy chậm có thể chưa kịp render khi `onTranscripts` chạy.
    await waitFor(() => expect(result.current.heard).toBe('apple'));
    expect(result.current.error).toBeNull();
    unmount();
  });

  it('lỗi liên tiếp nhiều lần thì dừng và báo lỗi', async () => {
    installRecognizer(['network', 'network', 'network', ['apple']]);
    const { onTranscripts, result, unmount } = setup();

    await waitFor(() => expect(result.current.error).toBe('failed'), { timeout: 3000 });
    expect(onTranscripts).not.toHaveBeenCalled();
    unmount();
  });

  it('bị chặn micro thì dừng ngay', async () => {
    installRecognizer(['not-allowed']);
    const { result, unmount } = setup();

    await waitFor(() => expect(result.current.error).toBe('denied'));
    expect(result.current.listening).toBe(false);
    unmount();
  });
});
