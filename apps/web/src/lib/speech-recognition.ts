import { blockSpeaker } from './speech';

/** Phần nhỏ của Web Speech API mà app dùng, vì TypeScript chưa có sẵn kiểu này. */
interface RecognitionAlternative {
  transcript: string;
  /** 0 đến 1. Vài trình duyệt không trả hoặc luôn trả 0. */
  confidence?: number;
}

interface RecognitionResult extends ArrayLike<RecognitionAlternative> {
  /** Thiếu ở vài trình duyệt cũ: coi như kết quả cuối. */
  isFinal?: boolean;
}

interface RecognitionEvent {
  results: ArrayLike<RecognitionResult>;
}

interface Recognition {
  lang: string;
  maxAlternatives: number;
  interimResults: boolean;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  onstart?: (() => void) | null;
  onaudiostart?: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type RecognitionConstructor = new () => Recognition;

/** `aborted`: người học bấm Dừng, không phải lỗi cần báo. */
export type ListenFailure = 'unsupported' | 'denied' | 'no-speech' | 'failed' | 'aborted';

export class ListenError extends Error {
  override name = 'ListenError';

  constructor(readonly reason: ListenFailure) {
    super(reason);
  }
}

function recognitionConstructor(): RecognitionConstructor | null {
  if (typeof window === 'undefined') {
    return null;
  }
  // Các trình duyệt nhúng (in-app WebView) hoặc trình duyệt OEM nội bộ thường không hỗ trợ Google Speech Service
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const isKnownUnsupportedBrowser =
    /Zalo|FBAN|FBAV|Instagram|MicroMessenger|VivoBrowser|vivo|HeyTapBrowser|MiuiBrowser/i.test(ua);
  if (isKnownUnsupportedBrowser) {
    return null;
  }

  const scope = window as unknown as Record<string, RecognitionConstructor | undefined>;
  return scope.SpeechRecognition ?? scope.webkitSpeechRecognition ?? null;
}

export function isRecognitionSupported(): boolean {
  return recognitionConstructor() !== null;
}

const MAX_ALTERNATIVES = 10;
/** Dưới mức này máy gần như đoán mò, hay gặp khi nói nhỏ hoặc ồn. */
const LOW_CONFIDENCE = 0.5;
/** Sau khi bấm Dừng, chờ trình duyệt trả câu cuối tối đa chừng này rồi tự đóng. */
const STOP_GRACE_MS = 1500;
/** Trình duyệt không báo `audiostart` thì sau chừng này kể từ `start` mới coi là micro đã thu. */
const AUDIO_START_FALLBACK_MS = 600;
/**
 * Chrome Android đánh dấu nhầm câu tạm là câu cuối (`isFinal`, độ chắc 0, chỉ một phương án). Chờ
 * thêm chừng này để nhận câu cuối thật, có đủ các phương án để chấm.
 */
const FINAL_SETTLE_MS = 700;

/**
 * Tiếng Anh luôn nhận bằng bộ `en-US`, kể cả khi giọng đọc mẫu chọn Anh-Anh: bộ này nhận giọng
 * người Việt tốt hơn `en-GB`. Ngôn ngữ khác giữ nguyên mã của bộ từ.
 */
export function recognitionLang(lang: string): string {
  return lang.toLowerCase().startsWith('en') ? 'en-US' : lang;
}

export interface ListenOptions {
  /** Huỷ lần nghe, bỏ mọi câu đã nghe, promise bị từ chối với `aborted`. */
  signal?: AbortSignal;
  /** Người học bấm Dừng: ngưng thu nhưng vẫn trả câu đã nghe được, chưa nghe gì thì `aborted`. */
  stopSignal?: AbortSignal;
  /** Micro đã thật sự thu âm. Chỉ từ lúc này mới nên báo "Đang nghe", nói sớm hơn sẽ mất âm đầu. */
  onAudioStart?: () => void;
  /** Câu máy đang nghe được, cập nhật liên tục để người học biết micro có bắt được tiếng. */
  onInterim?: (transcript: string) => void;
  /** Kết quả sắp trả không đáng tin: chỉ là câu tạm, hoặc máy báo độ chắc thấp. */
  onUnsure?: () => void;
}

/**
 * Nghe một lần và trả các câu nhận dạng được, câu chắc chắn nhất đứng đầu.
 * Trình duyệt tự xin quyền micro ở lần đầu. Bật kết quả tạm để khi phiên nghe tắt mà không có
 * kết quả cuối (hay gặp trên Safari iOS và vài máy Android) vẫn còn câu tạm cuối cùng để chấm.
 */
export function listenOnce(lang: string, options: ListenOptions = {}): Promise<string[]> {
  const { signal, stopSignal, onAudioStart, onInterim, onUnsure } = options;
  const Constructor = recognitionConstructor();
  if (!Constructor) {
    return Promise.reject(new ListenError('unsupported'));
  }
  if (signal?.aborted) {
    return Promise.reject(new ListenError('aborted'));
  }
  return new Promise((resolve, reject) => {
    const recognition = new Constructor();
    const releaseSpeaker = blockSpeaker();
    let settled = false;
    let stopRequested = false;
    let interim: string[] = [];
    let stopTimer: ReturnType<typeof setTimeout> | undefined;
    let audioTimer: ReturnType<typeof setTimeout> | undefined;
    let settleTimer: ReturnType<typeof setTimeout> | undefined;
    /** Câu cuối còn ngờ là câu tạm, đang chờ câu cuối thật. */
    let provisional: string[] = [];
    const finish = (action: () => void) => {
      if (!settled) {
        settled = true;
        clearTimeout(stopTimer);
        clearTimeout(audioTimer);
        clearTimeout(settleTimer);
        releaseSpeaker();
        action();
      }
    };
    /** Hết phiên mà không có kết quả cuối: dùng câu tạm nếu có. */
    const finishWithInterim = (fallback: ListenFailure) =>
      finish(() => {
        if (provisional.length) {
          resolve(provisional);
        } else if (interim.length) {
          onUnsure?.();
          resolve(interim);
        } else {
          reject(new ListenError(stopRequested ? 'aborted' : fallback));
        }
      });

    recognition.lang = recognitionLang(lang);
    recognition.maxAlternatives = MAX_ALTERNATIVES;
    recognition.interimResults = true;

    let audioStarted = false;
    const markAudioStart = () => {
      if (!audioStarted) {
        audioStarted = true;
        onAudioStart?.();
      }
    };
    recognition.onaudiostart = markAudioStart;
    // `start` đến trước khi micro thu thật: báo "Đang nghe" lúc này thì mất âm đầu như /p/, /b/.
    recognition.onstart = () => {
      audioTimer = setTimeout(markAudioStart, AUDIO_START_FALLBACK_MS);
    };

    recognition.onresult = (event) => {
      const result = event.results[event.results.length - 1];
      if (!result || settled) return;
      const transcripts = Array.from(result, ({ transcript }) => transcript.trim()).filter(Boolean);
      if (result.isFinal === false) {
        if (transcripts.length) {
          interim = transcripts;
          onInterim?.(transcripts[0]!);
        }
        return;
      }
      if (result.isFinal && transcripts.length === 1 && result[0]?.confidence === 0) {
        provisional = transcripts;
        onInterim?.(transcripts[0]!);
        clearTimeout(settleTimer);
        settleTimer = setTimeout(() => {
          finishWithInterim('no-speech');
          recognition.abort();
        }, FINAL_SETTLE_MS);
        return;
      }
      if (transcripts.length) {
        const confidence = result[0]?.confidence ?? 0;
        finish(() => {
          // 0 nghĩa là trình duyệt không đo, không coi là thấp.
          if (confidence > 0 && confidence < LOW_CONFIDENCE) onUnsure?.();
          resolve(transcripts);
        });
      } else {
        finishWithInterim('no-speech');
      }
    };
    recognition.onerror = ({ error }) => {
      if (error === 'not-allowed') {
        finish(() => reject(new ListenError('denied')));
        return;
      }
      if (
        error === 'service-not-allowed' ||
        error === 'audio-capture' ||
        error === 'language-not-supported'
      ) {
        finish(() => reject(new ListenError('unsupported')));
        return;
      }
      finishWithInterim(error === 'no-speech' ? 'no-speech' : 'failed');
    };
    recognition.onend = () => finishWithInterim('no-speech');

    signal?.addEventListener(
      'abort',
      () => {
        finish(() => reject(new ListenError('aborted')));
        recognition.abort();
      },
      { once: true },
    );
    stopSignal?.addEventListener(
      'abort',
      () => {
        if (settled) return;
        stopRequested = true;
        recognition.stop();
        // Vài trình duyệt không gọi `onend` sau `stop()`: tự đóng để nút micro không treo.
        stopTimer = setTimeout(() => {
          finishWithInterim('no-speech');
          recognition.abort();
        }, STOP_GRACE_MS);
      },
      { once: true },
    );
    try {
      recognition.start();
    } catch {
      finish(() => reject(new ListenError('unsupported')));
    }
  });
}
