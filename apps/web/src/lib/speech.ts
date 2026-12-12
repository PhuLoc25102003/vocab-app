import { TTS_MAX_TEXT_LENGTH, type TtsRate } from '@vocab/shared';
import { BROWSER_API_URL } from './http';

export type Accent = 'en-US' | 'en-GB';
export type SpeechRate = TtsRate;

export interface SpeechSettings {
  accent: Accent;
  rate: SpeechRate;
}

export const DEFAULT_SPEECH_SETTINGS: SpeechSettings = { accent: 'en-GB', rate: 'normal' };
const RATES: Record<SpeechRate, number> = { normal: 1, slow: 0.7 };
const STORAGE_KEY = 'vocab.speech';
const IN_APP_UA_PATTERN =
  /Zalo|FBAN|FBAV|Messenger|Instagram|Line\/|TikTok|musical_ly|BytedanceWebview/i;

export function isZaloBrowser(): boolean {
  return typeof navigator !== 'undefined' && /Zalo/i.test(navigator.userAgent);
}

export function isInAppBrowser(): boolean {
  return typeof navigator !== 'undefined' && IN_APP_UA_PATTERN.test(navigator.userAgent);
}

export function isNativeSpeechSupported(): boolean {
  return (
    typeof window !== 'undefined' && 'speechSynthesis' in window && Boolean(window.speechSynthesis)
  );
}

export function isSpeechSupported(): boolean {
  return (
    typeof window !== 'undefined' && (typeof Audio !== 'undefined' || 'speechSynthesis' in window)
  );
}

/** Lựa chọn giọng lưu trên thiết bị. Không đọc được thì dùng mặc định (Anh - Anh). */
export function loadSpeechSettings(): SpeechSettings {
  try {
    const saved: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? 'null');
    if (saved && typeof saved === 'object') {
      const { accent, rate } = saved as Record<string, unknown>;
      return {
        accent: accent === 'en-US' ? 'en-US' : 'en-GB',
        rate: rate === 'slow' ? 'slow' : 'normal',
      };
    }
  } catch {
    // Chế độ riêng tư hoặc dữ liệu hỏng: dùng mặc định.
  }
  return DEFAULT_SPEECH_SETTINGS;
}

export function saveSpeechSettings(settings: SpeechSettings): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('vocab:speech-settings-changed', { detail: settings }));
    }
  } catch {
    // Không lưu được thì chỉ áp dụng trong phiên này.
  }
}

/** Đổi nhanh tốc độ đọc giữa bình thường (1.0x) và chậm (0.7x) trực tiếp trên chế độ học */
export function toggleSpeechRate(): SpeechRate {
  const current = loadSpeechSettings();
  const nextRate: SpeechRate = current.rate === 'normal' ? 'slow' : 'normal';
  saveSpeechSettings({ ...current, rate: nextRate });
  return nextRate;
}

/** Nội dung tiếng Anh đọc theo giọng người dùng chọn, ngôn ngữ khác giữ nguyên. */
function targetLang(lang: string, accent: Accent): string {
  return lang.toLowerCase().startsWith('en') ? accent : lang;
}

/** Ưu tiên giọng tự nhiên AI (Natural/Neural/Online/Google), phát âm chuẩn và rõ ràng */
function scoreVoice(
  voice: { lang: string; name: string; default?: boolean },
  wanted: string,
): number {
  const voiceLang = voice.lang.toLowerCase().replace('_', '-');
  const name = voice.name.toLowerCase();
  let score = 0;

  if (voiceLang === wanted) {
    score += 100;
  } else if (voiceLang.startsWith(wanted.split('-')[0] ?? wanted)) {
    score += 50;
  } else {
    return -1;
  }

  if (name.includes('natural') || name.includes('neural') || name.includes('online')) {
    score += 40;
  } else if (name.includes('google')) {
    score += 30;
  }

  if (
    name.includes('female') ||
    name.includes('sonia') ||
    name.includes('libby') ||
    name.includes('hazel')
  ) {
    score += 5;
  }

  if (voice.default) {
    score += 2;
  }

  return score;
}

/** Giọng có trên máy khớp đúng mã, ưu tiên giọng AI tự nhiên rõ ràng. */
export function findVoice(lang: string): SpeechSynthesisVoice | undefined {
  if (!isNativeSpeechSupported()) return undefined;
  const voices = window.speechSynthesis?.getVoices?.() ?? [];
  const wanted = lang.toLowerCase();

  let bestVoice: SpeechSynthesisVoice | undefined;
  let bestScore = -1;

  for (const voice of voices) {
    const score = scoreVoice(voice, wanted);
    if (score > bestScore) {
      bestScore = score;
      bestVoice = voice;
    }
  }

  return bestVoice;
}

/** Máy có giọng đúng giọng địa phương đã chọn không, để báo khi phải dùng giọng khác. */
export function hasExactVoice(lang: string): boolean {
  const voice = findVoice(lang);
  return voice?.lang.toLowerCase().replace('_', '-') === lang.toLowerCase();
}

export function buildTtsUrl(text: string, lang: string, rate: SpeechRate): string {
  const trimmed = text.trim().slice(0, TTS_MAX_TEXT_LENGTH);
  const params = new URLSearchParams({ text: trimmed, lang, rate });
  const base = BROWSER_API_URL.replace(/\/+$/, '');
  return `${base}/tts?${params.toString()}`;
}

/**
 * Số phiên micro đang mở. Micro mở thì loa phải im: nếu không, học sinh bật micro rồi bấm loa cho
 * máy đọc hộ; loa cũng chen vào làm máy nhận dạng nghe không ra giọng người học.
 */
let openMics = 0;
const speakerListeners = new Set<() => void>();

export function isSpeakerBlocked(): boolean {
  return openMics > 0;
}

export function subscribeSpeakerBlocked(listener: () => void): () => void {
  speakerListeners.add(listener);
  return () => speakerListeners.delete(listener);
}

/** Tắt tiếng đang phát và khoá loa tới khi gọi hàm trả về. */
export function blockSpeaker(): () => void {
  stopSpeaking();
  openMics += 1;
  speakerListeners.forEach((notify) => notify());
  let released = false;
  return () => {
    if (released) return;
    released = true;
    openMics -= 1;
    speakerListeners.forEach((notify) => notify());
  };
}

let sharedAudio: HTMLAudioElement | null = null;
const MAX_PRELOADED_TTS = 100;
const preloadedTtsUrls = new Set<string>();

/** Tải trước MP3 vào HTTP cache trình duyệt cho câu tiếp theo để bấm loa phát gần như tức thì. */
export function preloadSpeech(
  text: string,
  lang = 'en-GB',
  options: { slow?: boolean } = {},
): void {
  if (
    typeof window === 'undefined' ||
    typeof fetch !== 'function' ||
    typeof Audio === 'undefined'
  ) {
    return;
  }
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (connection?.saveData) return;

  const cleanText = text.trim();
  if (!cleanText) return;

  const settings = loadSpeechSettings();
  const target = targetLang(lang, settings.accent);
  const isSlow = options.slow !== undefined ? options.slow : settings.rate === 'slow';
  const rate: SpeechRate = isSlow ? 'slow' : 'normal';
  const url = buildTtsUrl(cleanText, target, rate);

  if (preloadedTtsUrls.has(url)) return;
  if (preloadedTtsUrls.size >= MAX_PRELOADED_TTS) {
    preloadedTtsUrls.clear();
  }
  preloadedTtsUrls.add(url);

  try {
    void fetch(url).catch(() => {
      preloadedTtsUrls.delete(url);
    });
  } catch {
    preloadedTtsUrls.delete(url);
  }
}

function getSharedAudio(): HTMLAudioElement | null {
  if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
  if (!sharedAudio || !(sharedAudio instanceof Audio)) {
    sharedAudio = new Audio();
  }
  return sharedAudio;
}

export function stopSpeaking(): void {
  if (typeof window === 'undefined') return;
  if (isNativeSpeechSupported()) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Bỏ qua lỗi trình duyệt cũ
    }
  }
  if (sharedAudio) {
    try {
      sharedAudio.onerror = null;
      sharedAudio.pause();
      sharedAudio.currentTime = 0;
    } catch {
      // Bỏ qua lỗi audio
    }
  }
}

function speakWithBrowserSynth(text: string, lang: string, rate: SpeechRate): boolean {
  if (!isNativeSpeechSupported() || typeof SpeechSynthesisUtterance === 'undefined') {
    return false;
  }
  try {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    const voice = findVoice(lang);
    if (voice) utterance.voice = voice;
    utterance.rate = RATES[rate];
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    }
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    return false;
  }
}

/**
 * Phát âm thống nhất qua Edge TTS từ API (`/tts`) để mọi thiết bị và Zalo WebView
 * đều nghe đúng giọng chuẩn. Chỉ dùng `speechSynthesis` làm dự phòng khi API lỗi.
 */
export function speak(text: string, lang = 'en-GB', options: { slow?: boolean } = {}): void {
  if (!isSpeechSupported() || isSpeakerBlocked()) return;
  const cleanText = text.trim();
  if (!cleanText) return;

  stopSpeaking();

  const settings = loadSpeechSettings();
  const target = targetLang(lang, settings.accent);
  const isSlow = options.slow !== undefined ? options.slow : settings.rate === 'slow';
  const rate: SpeechRate = isSlow ? 'slow' : 'normal';

  const audio = getSharedAudio();
  if (!audio) {
    speakWithBrowserSynth(cleanText, target, rate);
    return;
  }

  let fallbackTriggered = false;
  const fallbackToBrowser = () => {
    if (fallbackTriggered || isInAppBrowser() || isSpeakerBlocked()) return;
    fallbackTriggered = true;
    speakWithBrowserSynth(cleanText, target, rate);
  };

  audio.src = buildTtsUrl(cleanText, target, rate);
  audio.playbackRate = 1;
  audio.onerror = fallbackToBrowser;

  try {
    // Gọi play() đồng bộ trong luồng click để không bị iOS/Zalo WebView chặn Autoplay.
    const playResult = audio.play();
    if (playResult && typeof playResult.catch === 'function') {
      playResult.catch((err: unknown) => {
        if (err instanceof Error && err.name === 'AbortError') return;
        fallbackToBrowser();
      });
    }
  } catch {
    fallbackToBrowser();
  }
}
