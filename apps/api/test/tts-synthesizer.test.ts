import { describe, expect, it } from 'vitest';
import { resolveEdgeVoice } from '../src/infrastructure/tts/tts-synthesizer';

describe('resolveEdgeVoice', () => {
  it('chọn đúng giọng Neural cho mã ngôn ngữ đầy đủ hoặc rút gọn', () => {
    expect(resolveEdgeVoice('en-GB')).toBe('en-GB-SoniaNeural');
    expect(resolveEdgeVoice('en_US')).toBe('en-US-AriaNeural');
    expect(resolveEdgeVoice('en')).toBe('en-GB-SoniaNeural');
    expect(resolveEdgeVoice('vi')).toBe('vi-VN-HoaiMyNeural');
    expect(resolveEdgeVoice('vi-VN')).toBe('vi-VN-HoaiMyNeural');
    expect(resolveEdgeVoice('unknown-XX')).toBe('en-GB-SoniaNeural');
  });
});
