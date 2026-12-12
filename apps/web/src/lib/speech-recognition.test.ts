import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { isSpeakerBlocked, speak } from './speech';
import { listenOnce } from './speech-recognition';

interface FakeResult extends Array<{ transcript: string; confidence?: number }> {
  isFinal?: boolean;
}

class FakeRecognition {
  static last: FakeRecognition;
  onresult: ((event: { results: FakeResult[] }) => void) | null = null;
  onerror: ((event: { error: string }) => void) | null = null;
  onend: (() => void) | null = null;
  onstart: (() => void) | null = null;
  onaudiostart: (() => void) | null = null;
  start = vi.fn();
  stop = vi.fn();
  abort = vi.fn();
  constructor() {
    FakeRecognition.last = this;
  }
  emit(isFinal: boolean, confidence: number, ...transcripts: string[]) {
    const result: FakeResult = transcripts.map((transcript) => ({ transcript, confidence }));
    result.isFinal = isFinal;
    this.onresult?.({ results: [result] });
  }
}

describe('listenOnce', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('webkitSpeechRecognition', FakeRecognition);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('chỉ báo đang nghe khi micro thu thật, không phải ngay lúc start', () => {
    const onAudioStart = vi.fn();
    void listenOnce('en', { onAudioStart });
    FakeRecognition.last.onstart?.();
    expect(onAudioStart).not.toHaveBeenCalled();
    FakeRecognition.last.onaudiostart?.();
    expect(onAudioStart).toHaveBeenCalledOnce();
    vi.advanceTimersByTime(2000);
    expect(onAudioStart).toHaveBeenCalledOnce();
    FakeRecognition.last.emit(true, 0.9, 'apple');
  });

  it('trình duyệt không có audiostart thì báo sau một nhịp ngắn', () => {
    const onAudioStart = vi.fn();
    void listenOnce('en', { onAudioStart });
    FakeRecognition.last.onstart?.();
    vi.advanceTimersByTime(600);
    expect(onAudioStart).toHaveBeenCalledOnce();
    FakeRecognition.last.emit(true, 0.9, 'apple');
  });

  it('Chrome Android: câu "cuối" độ chắc 0 chỉ là câu tạm, chờ câu cuối thật', async () => {
    const heard = listenOnce('en');
    FakeRecognition.last.emit(true, 0, 'bear');
    vi.advanceTimersByTime(300);
    FakeRecognition.last.emit(true, 0.8, 'bear', 'pear');
    await expect(heard).resolves.toEqual(['bear', 'pear']);
  });

  it('không có câu nào khác thì dùng câu độ chắc 0', async () => {
    const heard = listenOnce('en');
    FakeRecognition.last.emit(true, 0, 'apple');
    vi.advanceTimersByTime(700);
    await expect(heard).resolves.toEqual(['apple']);
  });

  it('micro mở thì loa không phát, xong thì phát lại được', async () => {
    const play = vi.fn(() => Promise.resolve());
    vi.stubGlobal(
      'Audio',
      class {
        src = '';
        currentTime = 0;
        playbackRate = 1;
        onerror = null;
        pause = vi.fn();
        play = play;
      },
    );
    const heard = listenOnce('en');
    expect(isSpeakerBlocked()).toBe(true);
    speak('apple', 'en');
    expect(play).not.toHaveBeenCalled();

    FakeRecognition.last.emit(true, 0.9, 'apple');
    await heard;
    expect(isSpeakerBlocked()).toBe(false);
    speak('apple', 'en');
    expect(play).toHaveBeenCalledOnce();
  });
});
