import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  isInAppBrowser,
  isZaloBrowser,
  loadSpeechSettings,
  preloadSpeech,
  saveSpeechSettings,
  speak,
  toggleSpeechRate,
} from './speech';

class FakeUtterance {
  lang = '';
  rate = 1;
  voice: { lang: string } | null = null;
  constructor(readonly text: string) {}
}

function installSynth(voices: { lang: string; name: string }[]) {
  const spoken: FakeUtterance[] = [];
  vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance);
  Object.defineProperty(window, 'speechSynthesis', {
    configurable: true,
    value: {
      cancel: vi.fn(),
      resume: vi.fn(),
      paused: false,
      getVoices: () => voices,
      speak: (utterance: FakeUtterance) => spoken.push(utterance),
    },
  });
  return spoken;
}

function installAudioMock(playImpl: () => Promise<void> = () => Promise.resolve()) {
  const created: {
    src: string;
    playbackRate: number;
    onerror: (() => void) | null;
    play: ReturnType<typeof vi.fn>;
    pause: ReturnType<typeof vi.fn>;
    currentTime: number;
  }[] = [];

  class MockAudio {
    src = '';
    playbackRate = 1;
    currentTime = 0;
    onerror: (() => void) | null = null;
    pause = vi.fn();
    play = vi.fn(playImpl);
    constructor() {
      created.push(this);
    }
  }

  vi.stubGlobal('Audio', MockAudio);
  return created;
}

function mockUserAgent(ua: string) {
  vi.stubGlobal('navigator', { ...window.navigator, userAgent: ua });
}

describe('giọng đọc', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    Reflect.deleteProperty(window, 'speechSynthesis');
    window.localStorage.clear();
  });

  it('lưu và đọc lựa chọn, dữ liệu hỏng thì về mặc định', () => {
    expect(loadSpeechSettings()).toEqual({ accent: 'en-GB', rate: 'normal' });
    saveSpeechSettings({ accent: 'en-US', rate: 'slow' });
    expect(loadSpeechSettings()).toEqual({ accent: 'en-US', rate: 'slow' });
    window.localStorage.setItem('vocab.speech', '{hỏng');
    expect(loadSpeechSettings()).toEqual({ accent: 'en-GB', rate: 'normal' });
  });

  it('toggleSpeechRate đổi qua lại giữa normal và slow trực tiếp', () => {
    expect(loadSpeechSettings().rate).toBe('normal');
    expect(toggleSpeechRate()).toBe('slow');
    expect(loadSpeechSettings().rate).toBe('slow');
    expect(toggleSpeechRate()).toBe('normal');
    expect(loadSpeechSettings().rate).toBe('normal');
  });

  it('ưu tiên phát âm qua API /tts theo giọng và tốc độ đã chọn, tái sử dụng một Audio element', () => {
    const audios = installAudioMock();
    saveSpeechSettings({ accent: 'en-GB', rate: 'normal' });

    speak('apple', 'en');
    speak('apple', 'en', { slow: true });
    speak('quả táo', 'vi');

    expect(audios).toHaveLength(1);
    const [audio] = audios;
    expect(audio?.play).toHaveBeenCalledTimes(3);
    expect(audio?.pause).toHaveBeenCalledTimes(2);
    expect(audio?.src).toContain('/tts?text=qu%E1%BA%A3+t%C3%A1o&lang=vi&rate=normal');
  });

  it('truyền đúng tham số accent en-US và slow cho endpoint /tts', () => {
    const audios = installAudioMock();
    saveSpeechSettings({ accent: 'en-US', rate: 'normal' });

    speak('schedule', 'en', { slow: true });

    expect(audios[0]?.src).toContain('/tts?text=schedule&lang=en-US&rate=slow');
    expect(audios[0]?.playbackRate).toBe(1);
  });

  it('dự phòng sang speechSynthesis khi Audio lỗi ở trình duyệt thường', () => {
    const audios = installAudioMock();
    const spoken = installSynth([{ lang: 'en-GB', name: 'Anh' }]);
    mockUserAgent('Mozilla/5.0 Chrome/130.0.0.0');
    saveSpeechSettings({ accent: 'en-GB', rate: 'normal' });

    speak('hello', 'en');
    audios[0]?.onerror?.();

    expect(spoken).toHaveLength(1);
    expect(spoken[0]?.lang).toBe('en-GB');
  });

  it('nhận diện Zalo WebView và phát đồng bộ qua Audio mà không fallback về speechSynthesis', () => {
    const audios = installAudioMock();
    const spoken = installSynth([{ lang: 'en-GB', name: 'Anh' }]);
    mockUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Zalo/24.10');

    expect(isZaloBrowser()).toBe(true);
    expect(isInAppBrowser()).toBe(true);

    speak('hello', 'en-GB');
    expect(audios[0]?.play).toHaveBeenCalledTimes(1);
    audios[0]?.onerror?.();
    expect(spoken).toHaveLength(0);
  });

  it('dùng speechSynthesis khi môi trường không có HTML5 Audio', () => {
    const spoken = installSynth([
      { lang: 'en-US', name: 'Mỹ' },
      { lang: 'en-GB', name: 'Anh' },
    ]);
    vi.stubGlobal('Audio', undefined);
    saveSpeechSettings({ accent: 'en-GB', rate: 'normal' });

    speak('apple', 'en');
    speak('apple', 'en', { slow: true });

    expect(spoken.map(({ lang, rate }) => [lang, rate])).toEqual([
      ['en-GB', 1],
      ['en-GB', 0.7],
    ]);
  });

  it('preloadSpeech tải trước URL /tts một lần duy nhất và bỏ qua khi bật tiết kiệm dữ liệu', () => {
    installAudioMock();
    const fetchMock = vi.fn().mockResolvedValue(new Response());
    vi.stubGlobal('fetch', fetchMock);
    saveSpeechSettings({ accent: 'en-GB', rate: 'normal' });

    preloadSpeech('banana', 'en');
    preloadSpeech('banana', 'en');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toContain('/tts?text=banana&lang=en-GB&rate=normal');

    vi.stubGlobal('navigator', { ...window.navigator, connection: { saveData: true } });
    preloadSpeech('orange', 'en');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
