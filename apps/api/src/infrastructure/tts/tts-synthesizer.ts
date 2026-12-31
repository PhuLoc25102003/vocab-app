import { Logger } from '@nestjs/common';
import type { TtsRate } from '@vocab/shared';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';

export const TTS_SYNTHESIZER = Symbol('TTS_SYNTHESIZER');

export interface TtsSynthInput {
  text: string;
  lang: string;
  rate: TtsRate;
}

export interface ITtsSynthesizer {
  synthesize(input: TtsSynthInput): Promise<Buffer>;
}

const EDGE_TIMEOUT_MS = 8_000;
const GOOGLE_TTS_MAX_CHUNK = 180;

const EDGE_VOICE_BY_LOCALE: Record<string, string> = {
  'en-gb': 'en-GB-SoniaNeural',
  'en-us': 'en-US-AriaNeural',
  'vi-vn': 'vi-VN-HoaiMyNeural',
  'ja-jp': 'ja-JP-NanamiNeural',
  'ko-kr': 'ko-KR-SunHiNeural',
  'zh-cn': 'zh-CN-XiaoxiaoNeural',
  'fr-fr': 'fr-FR-DeniseNeural',
  'de-de': 'de-DE-KatjaNeural',
  'es-es': 'es-ES-ElviraNeural',
};

const EDGE_VOICE_BY_LANG: Record<string, string> = {
  en: 'en-GB-SoniaNeural',
  vi: 'vi-VN-HoaiMyNeural',
  ja: 'ja-JP-NanamiNeural',
  ko: 'ko-KR-SunHiNeural',
  zh: 'zh-CN-XiaoxiaoNeural',
  fr: 'fr-FR-DeniseNeural',
  de: 'de-DE-KatjaNeural',
  es: 'es-ES-ElviraNeural',
};

export function resolveEdgeVoice(lang: string): string {
  const normalized = lang.trim().toLowerCase().replace('_', '-');
  const exact = EDGE_VOICE_BY_LOCALE[normalized];
  if (exact) return exact;
  const base = normalized.split('-')[0] ?? 'en';
  return EDGE_VOICE_BY_LANG[base] ?? 'en-GB-SoniaNeural';
}

function escapeXml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function splitTextForGoogle(text: string): string[] {
  if (text.length <= GOOGLE_TTS_MAX_CHUNK) return [text];
  const chunks: string[] = [];
  let remaining = text;
  while (remaining.length > GOOGLE_TTS_MAX_CHUNK) {
    let cut = remaining.lastIndexOf(' ', GOOGLE_TTS_MAX_CHUNK);
    if (cut <= 0) cut = GOOGLE_TTS_MAX_CHUNK;
    chunks.push(remaining.slice(0, cut).trim());
    remaining = remaining.slice(cut).trim();
  }
  if (remaining) chunks.push(remaining);
  return chunks.filter(Boolean);
}

async function synthesizeWithEdge({ text, lang, rate }: TtsSynthInput): Promise<Buffer> {
  const voice = resolveEdgeVoice(lang);
  const tts = new MsEdgeTTS({
    connectionTimeoutMs: EDGE_TIMEOUT_MS,
    synthesisTimeoutMs: EDGE_TIMEOUT_MS,
  });

  try {
    await tts.setMetadata(voice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
    const { audioStream } = tts.toStream(escapeXml(text), {
      rate: rate === 'slow' ? '-30%' : '+0%',
    });

    const chunks: Buffer[] = [];
    for await (const chunk of audioStream) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk as Uint8Array));
    }
    const audio = Buffer.concat(chunks);
    if (audio.length === 0) {
      throw new Error('Edge TTS trả về dữ liệu rỗng');
    }
    return audio;
  } finally {
    tts.close();
  }
}

async function fetchGoogleChunk(chunk: string, lang: string, rate: TtsRate): Promise<Buffer> {
  const params = new URLSearchParams({
    ie: 'UTF-8',
    client: 'tw-ob',
    tl: lang,
    q: chunk,
  });
  if (rate === 'slow') {
    params.set('ttsspeed', '0.5');
  }
  const response = await fetch(`https://translate.google.com/translate_tts?${params.toString()}`, {
    signal: AbortSignal.timeout(EDGE_TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`Google TTS lỗi HTTP ${response.status}`);
  }
  const buffer = Buffer.from(await response.arrayBuffer());
  if (buffer.length === 0) {
    throw new Error('Google TTS trả về dữ liệu rỗng');
  }
  return buffer;
}

async function synthesizeWithGoogle({ text, lang, rate }: TtsSynthInput): Promise<Buffer> {
  const chunks = splitTextForGoogle(text);
  const buffers = await Promise.all(chunks.map((chunk) => fetchGoogleChunk(chunk, lang, rate)));
  return Buffer.concat(buffers);
}

/** Dùng Microsoft Edge TTS (Neural) làm nguồn chính, tự chuyển sang Google TTS nếu Edge lỗi. */
export class EdgeTtsSynthesizer implements ITtsSynthesizer {
  private readonly logger = new Logger(EdgeTtsSynthesizer.name);

  async synthesize(input: TtsSynthInput): Promise<Buffer> {
    try {
      return await synthesizeWithEdge(input);
    } catch (edgeError) {
      this.logger.warn(
        `Edge TTS thất bại (${edgeError instanceof Error ? edgeError.message : 'unknown'}), chuyển sang Google TTS fallback`,
      );
      return synthesizeWithGoogle(input);
    }
  }
}
