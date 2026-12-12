import { describe, expect, it } from 'vitest';
import { analyzeSpokenText, judgeSpokenTranscripts } from './spoken-feedback';

const issuesOf = (expected: string, heard: string, phonetic?: string) =>
  analyzeSpokenText(expected, heard, phonetic).issues;

describe('analyzeSpokenText', () => {
  describe('đọc đúng', () => {
    it('không có ghi chú khi máy ghi đúng cách viết, kể cả dấu câu và mạo từ', () => {
      expect(analyzeSpokenText('apple', 'Apple.')).toEqual({ isCorrect: true, issues: [] });
      expect(analyzeSpokenText('apple', 'an apple')).toEqual({ isCorrect: true, issues: [] });
      expect(analyzeSpokenText('give up sth', 'give up')).toEqual({ isCorrect: true, issues: [] });
    });

    it('báo máy ghi cách viết khác nhưng đọc giống (two thành to, colour thành color)', () => {
      expect(issuesOf('two', 'to')).toEqual([{ kind: 'same_sound', word: 'two', heardPart: 'to' }]);
      expect(issuesOf('write', 'right')).toEqual([
        { kind: 'same_sound', word: 'write', heardPart: 'right' },
      ]);
      expect(issuesOf('colour', 'color')[0]?.kind).toBe('same_sound');
      expect(issuesOf('four', '4')[0]).toMatchObject({ kind: 'same_sound', heardPart: '4' });
    });
  });

  describe('âm cuối', () => {
    it('chỉ ra thiếu âm cuối và tô cả phụ âm cuối', () => {
      expect(issuesOf('mouth', 'mout')).toEqual([
        {
          kind: 'missing_final',
          word: 'mouth',
          range: [3, 5],
          expectedPart: 'th',
          sound: 'th',
        },
      ]);
      expect(issuesOf('important', 'importan')[0]).toMatchObject({
        kind: 'missing_final',
        expectedPart: 't',
        sound: 't',
      });
      expect(issuesOf('fish', 'fi')[0]).toMatchObject({
        kind: 'missing_final',
        expectedPart: 'sh',
        sound: 'sh',
      });
    });

    it('chỉ ra đọc sai âm cuối, cần âm nào và máy nghe ra gì', () => {
      expect(issuesOf('cat', 'cap')).toEqual([
        {
          kind: 'wrong_final',
          word: 'cat',
          range: [2, 3],
          expectedPart: 't',
          heardPart: 'p',
          sound: 't',
        },
      ]);
      expect(issuesOf('bed', 'bet')[0]).toMatchObject({
        kind: 'wrong_final',
        expectedPart: 'd',
        heardPart: 't',
        sound: 'd',
      });
      expect(issuesOf('mouth', 'mount')[0]).toMatchObject({
        kind: 'wrong_final',
        expectedPart: 'th',
        heardPart: 'nt',
      });
      expect(issuesOf('dog', 'dock')[0]).toMatchObject({
        kind: 'wrong_final',
        expectedPart: 'g',
        heardPart: 'ck',
      });
    });

    it('tính e câm vào âm cuối (five đọc thành fife)', () => {
      expect(issuesOf('five', 'fife')[0]).toMatchObject({
        kind: 'wrong_final',
        range: [2, 4],
        expectedPart: 've',
        sound: 'v',
      });
      expect(issuesOf('nice', 'nights')[0]?.kind).toBe('different_word');
    });

    it('báo thừa âm cuối, nhất là đuôi số nhiều', () => {
      expect(issuesOf('apple', 'apples')).toEqual([
        { kind: 'extra_final', word: 'apple', heardPart: 's', sound: 's' },
      ]);
      expect(issuesOf('box', 'boxes')[0]).toMatchObject({ kind: 'extra_final', heardPart: 'es' });
      expect(issuesOf('cook', 'cooked')[0]).toMatchObject({ kind: 'extra_final', heardPart: 'ed' });
    });

    it('lấy âm cuối theo phiên âm của thẻ khi có', () => {
      expect(issuesOf('rose', 'row', '/rəʊz/')[0]).toMatchObject({
        kind: 'wrong_final',
        expectedPart: 'se',
        sound: 'z',
      });
      expect(issuesOf('cat', 'cap', '/kæt/')[0]).toMatchObject({ sound: 't' });
      expect(issuesOf('change', 'chain', '/tʃeɪndʒ/')[0]).toMatchObject({ sound: 'j' });
    });
  });

  describe('âm đầu và nguyên âm', () => {
    it('chỉ ra sai âm đầu', () => {
      expect(issuesOf('mouth', 'south')).toEqual([
        {
          kind: 'wrong_initial',
          word: 'mouth',
          range: [0, 1],
          expectedPart: 'm',
          heardPart: 's',
          sound: 'm',
        },
      ]);
      expect(issuesOf('think', 'sink')[0]).toMatchObject({
        kind: 'wrong_initial',
        expectedPart: 'th',
        heardPart: 's',
        sound: 'th',
      });
    });

    it('chỉ ra sai hoặc thiếu nguyên âm ở giữa từ', () => {
      expect(issuesOf('ship', 'sheep')).toEqual([
        {
          kind: 'wrong_middle',
          word: 'ship',
          range: [2, 3],
          expectedPart: 'i',
          heardPart: 'ee',
          vowel: true,
        },
      ]);
      expect(issuesOf('mouth', 'moth')[0]).toMatchObject({
        kind: 'missing_middle',
        expectedPart: 'u',
        vowel: true,
      });
    });
  });

  describe('cụm từ', () => {
    it('chỉ ra từ bị thiếu, bị thừa và từ đọc sai trong cụm', () => {
      expect(issuesOf('good morning', 'good')).toEqual([{ kind: 'missing_word', word: 'morning' }]);
      expect(issuesOf('good morning', 'good mornin')[0]).toMatchObject({
        kind: 'missing_final',
        word: 'morning',
        expectedPart: 'ng',
        sound: 'ng',
      });
      expect(issuesOf('thank you', 'thank very you')).toEqual([
        { kind: 'extra_word', word: 'very' },
      ]);
    });

    it('không bắt lỗi mạo từ thừa khi cụm đã sai chỗ khác', () => {
      expect(issuesOf('ice cream', 'an ice crème').map(({ kind }) => kind)).not.toContain(
        'extra_word',
      );
    });

    it('so với phương án gần nhất khi mục từ có gạch chéo', () => {
      expect(issuesOf('autumn / fall', 'fal')[0]).toMatchObject({
        kind: 'missing_final',
        word: 'fall',
      });
    });
  });

  it('báo từ khác hẳn khi gần như không khớp chữ nào', () => {
    expect(issuesOf('apple', 'orange')).toEqual([
      { kind: 'different_word', word: 'apple', heardPart: 'orange' },
    ]);
  });

  it('không có ghi chú khi không nghe được gì', () => {
    expect(analyzeSpokenText('apple', '')).toEqual({ isCorrect: false, issues: [] });
  });
});

describe('judgeSpokenTranscripts', () => {
  it.each([
    ['apple', ['ample', 'apple'], 'apple'],
    ['think', ['sink', 'think'], 'think'],
    ['go', ['no', 'go'], 'go'],
    ['mouth', ['mouse', 'mouth'], 'mouth'],
    ['phương án thứ ba', ['ample', 'maple', 'apple'], 'apple'],
    // Máy hay lẫn hai âm cùng khẩu hình: có từ cần đọc trong danh sách thì tính đúng.
    ['pear', ['bear', 'pear'], 'pear'],
    ['bin', ['pin', 'been', 'bin'], 'bin'],
    ['dog', ['dock', 'dog'], 'dog'],
    ['bed', ['bet', 'bed'], 'bed'],
  ])('tính đúng %s khi máy xếp nó ở phương án sau', (_, transcripts, expected) => {
    expect(judgeSpokenTranscripts(expected, transcripts)).toEqual({
      verdict: 'correct',
      value: expected,
    });
  });

  it.each([
    ['mất âm cuối th', 'mouth', ['mout', 'mouth']],
    ['mất âm cuối g', 'dog', ['do', 'dog']],
    ['sai âm cuối khác', 'cat', ['cap', 'cat']],
    ['thừa đuôi số nhiều', 'apple', ['apples', 'apple']],
    ['thiếu từ', 'good morning', ['good', 'good morning']],
    ['chỉ lệch b và p', 'pear', ['bear']],
    ['chỉ lệch p và b', 'bad', ['pad']],
    ['từ cần đọc nằm quá xa', 'apple', ['ample', 'a', 'b', 'c', 'd', 'apple']],
  ])('chưa kết luận khi %s', (_, expected, transcripts) => {
    expect(judgeSpokenTranscripts(expected, transcripts)).toEqual({
      verdict: 'unclear',
      value: transcripts[0],
    });
  });

  it.each([
    ['bath', ['bat', 'bass']],
    ['apple', ['orange']],
    ['ship', ['sheep']],
    ['apple', []],
  ])('sai: %s', (expected, transcripts) => {
    expect(judgeSpokenTranscripts(expected, transcripts).verdict).toBe('wrong');
  });

  it.each([
    ['pea', 'P'],
    ['bee', 'B'],
    ['tea', 'T'],
    ['pour', 'poor'],
  ])('từ đọc y như tên chữ cái hay từ đồng âm: %s nghe thành %s vẫn đúng', (expected, heard) => {
    expect(judgeSpokenTranscripts(expected, [heard]).verdict).toBe('correct');
  });
});
