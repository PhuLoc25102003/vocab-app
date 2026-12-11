import { describe, expect, it } from 'vitest';
import { checkSentence, usesTerm, wordStem } from './sentence';

describe('Đặt câu: lọc bằng code (issue #501)', () => {
  it('nhận dạng biến đổi của từ', () => {
    expect(wordStem('ambition')).toBe('ambit');
    for (const sentence of [
      'She has big ambitions for the future.',
      'He is a very ambitious young man.',
      'They ambitiously planned the trip.',
    ]) {
      expect(usesTerm('ambition', sentence)).toBe(true);
    }
    expect(usesTerm('study', 'My brother studies English every day.')).toBe(true);
    expect(usesTerm('make', 'We are making a cake now.')).toBe(true);
    expect(usesTerm('(n) apple', 'I eat two apples every morning.')).toBe(true);
  });

  it('cụm từ phải đủ mọi từ, tiếng Trung so nguyên cụm', () => {
    expect(usesTerm('look after', 'I look after my little sister.')).toBe(true);
    expect(usesTerm('look after', 'I look at my little sister.')).toBe(false);
    expect(usesTerm('学习', '我每天学习中文。')).toBe(true);
  });

  it('báo lỗi câu thiếu từ, quá ngắn, quá dài, chép câu ví dụ', () => {
    expect(checkSentence('apple', '')).toBe('empty');
    expect(checkSentence('apple', 'Apples are red.')).toBe('tooShort');
    expect(checkSentence('apple', 'x'.repeat(201))).toBe('tooLong');
    expect(checkSentence('apple', 'I like eating bananas a lot.')).toBe('missingWord');
    expect(checkSentence('apple', 'I eat an apple every day!', 'I eat an apple every day.')).toBe(
      'copiedExample',
    );
    expect(checkSentence('apple', 'My mom bought five green apples.')).toBeNull();
  });
});
