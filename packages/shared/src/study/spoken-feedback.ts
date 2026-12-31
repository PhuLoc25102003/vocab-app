import { gradeSpokenText, levenshteinDistance } from './grading';

/**
 * Âm cần chú ý, khoá ASCII để web tra mẹo phát âm: th /θ/, dh /ð/, sh /ʃ/, zh /ʒ/, ch /tʃ/,
 * j /dʒ/, ng /ŋ/, ks /ks/ và các phụ âm đơn cùng tên.
 */
export type SoundKey =
  | 'th'
  | 'dh'
  | 'sh'
  | 'zh'
  | 'ch'
  | 'j'
  | 'ng'
  | 'ks'
  | 't'
  | 'd'
  | 'k'
  | 'g'
  | 'p'
  | 'b'
  | 'f'
  | 'v'
  | 's'
  | 'z'
  | 'l'
  | 'm'
  | 'n';

export type SpokenIssueKind =
  /** Đúng nhưng máy ghi cách viết khác (two thành to, colour thành color). */
  | 'same_sound'
  | 'missing_final'
  | 'wrong_final'
  | 'extra_final'
  | 'wrong_initial'
  | 'wrong_middle'
  | 'missing_middle'
  | 'missing_word'
  | 'extra_word'
  | 'different_word';

export interface SpokenIssue {
  kind: SpokenIssueKind;
  /** Từ cần đọc (chữ thường) có lỗi; với `extra_word` là từ bị thừa. */
  word: string;
  /** Đoạn chữ trong `word` đọc sai, để tô đậm: [đầu, cuối). */
  range?: [number, number];
  /** Phần đúng phải đọc. */
  expectedPart?: string;
  /** Phần máy nghe được ở vị trí đó. */
  heardPart?: string;
  /** Âm ở vị trí lỗi, để gợi ý cách đặt lưỡi, môi. */
  sound?: SoundKey;
  /** Đoạn sai ở giữa từ là nguyên âm. */
  vowel?: boolean;
}

export interface SpokenFeedback {
  isCorrect: boolean;
  issues: SpokenIssue[];
}

const ARTICLES = new Set(['a', 'an', 'the', 'to']);
const PLACEHOLDERS = new Set(['sb', 'sth', 'smb', 'smth', 'sbd', 'st', 'someone', 'something']);
const VOWELS = /^[aeiouy]+$/;

/** Chuẩn hoá giữ nguyên cách viết (không quy đồng âm) để so từng chữ. */
const plain = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFC')
    .replace(/[.,/#!$%^&*;:{}=\-_`~()?"'“”‘’]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** Các cách đọc hợp lệ của mục từ: tách gạch chéo, bỏ ngoặc, bỏ `to` đầu động từ và chỗ trống sb, sth. */
function plainCandidates(expected: string): string[] {
  const out = new Set<string>();
  for (const part of expected.split('/')) {
    for (const variant of [part, part.replace(/\([^)]*\)/g, ' ')]) {
      const words = plain(variant)
        .split(' ')
        .filter((word) => word && !PLACEHOLDERS.has(word));
      if (words.length === 0) continue;
      out.add(words.join(' '));
      if (words.length > 1 && words[0] === 'to') out.add(words.slice(1).join(' '));
    }
  }
  return [...out];
}

/** Phụ âm cuối hay gặp, dài trước ngắn sau, kèm âm của nó. */
const FINAL_GRAPHEMES: [string, SoundKey | null][] = [
  ['tch', 'ch'],
  ['dge', 'j'],
  ['th', 'th'],
  ['sh', 'sh'],
  ['ch', 'ch'],
  ['ng', 'ng'],
  ['nk', 'k'],
  ['ck', 'k'],
  ['ph', 'f'],
  ['gh', 'f'],
  ['ss', 's'],
  ['ll', 'l'],
  ['ff', 'f'],
  ['x', 'ks'],
  ['t', 't'],
  ['d', 'd'],
  ['k', 'k'],
  ['c', 'k'],
  ['g', 'g'],
  ['p', 'p'],
  ['b', 'b'],
  ['f', 'f'],
  ['v', 'v'],
  ['s', 's'],
  ['z', 'z'],
  ['l', 'l'],
  ['m', 'm'],
  ['n', 'n'],
  ['r', null],
];

/** Phụ âm đứng trước `e` câm ở cuối từ (five, cake, nice, page) và âm của nó. */
const SILENT_E: Record<string, SoundKey> = {
  v: 'v',
  k: 'k',
  c: 's',
  s: 's',
  z: 'z',
  t: 't',
  d: 'd',
  g: 'j',
  p: 'p',
  b: 'b',
  l: 'l',
  m: 'm',
  n: 'n',
  f: 'f',
  th: 'dh',
};

/** Vị trí và âm của phụ âm cuối theo cách viết; từ kết thúc bằng nguyên âm trả `null`. */
function finalConsonant(word: string): { start: number; sound: SoundKey | null } | null {
  const silent = /(th|[vkcsztdgpblmnf])e$/.exec(word);
  if (silent && word.length > 3 && !word.endsWith('ee')) {
    const consonant = silent[1]!;
    return { start: word.length - consonant.length - 1, sound: SILENT_E[consonant] ?? null };
  }
  for (const [grapheme, sound] of FINAL_GRAPHEMES) {
    if (word.endsWith(grapheme) && word.length > grapheme.length) {
      return { start: word.length - grapheme.length, sound };
    }
  }
  return null;
}

/** Âm cuối theo phiên âm IPA của thẻ (chính xác hơn cách viết); kết thúc bằng nguyên âm thì `null`. */
function finalSoundFromIpa(phonetic: string): SoundKey | null | undefined {
  const ipa = phonetic.replace(/[/[\]()ˈˌː.\s]/g, '');
  if (!ipa) return undefined;
  const endings: [string, SoundKey][] = [
    ['tʃ', 'ch'],
    ['dʒ', 'j'],
    ['ks', 'ks'],
    ['θ', 'th'],
    ['ð', 'dh'],
    ['ʃ', 'sh'],
    ['ʒ', 'zh'],
    ['ŋ', 'ng'],
    ['ɡ', 'g'],
  ];
  for (const [symbol, sound] of endings) if (ipa.endsWith(symbol)) return sound;
  const last = ipa.at(-1)!;
  if ('tdkgpbfvszlmn'.includes(last)) return last as SoundKey;
  return null;
}

const commonPrefix = (a: string, b: string) => {
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i += 1;
  return i;
};

/** Phân tích một từ đọc sai: sai ở âm đầu, giữa hay cuối, thiếu hay thừa âm. */
function analyzeWord(word: string, heard: string, finalSound?: SoundKey | null): SpokenIssue[] {
  const final = finalConsonant(word);
  const sound = finalSound === undefined ? (final?.sound ?? undefined) : (finalSound ?? undefined);

  if (heard === `${word}s` || heard === `${word}es`) {
    return [{ kind: 'extra_final', word, heardPart: heard.slice(word.length), sound: 's' }];
  }
  if (levenshteinDistance(word, heard) / Math.max(word.length, heard.length) > 0.6) {
    return [{ kind: 'different_word', word, heardPart: heard }];
  }
  if (word.startsWith(heard)) {
    // Tô cả phụ âm cuối: "mout" thiếu "th" chứ không chỉ chữ "h".
    const from = final && final.start < heard.length ? final.start : heard.length;
    return [
      {
        kind: 'missing_final',
        word,
        range: [from, word.length],
        expectedPart: word.slice(from),
        sound,
      },
    ];
  }
  if (heard.startsWith(word)) {
    return [{ kind: 'extra_final', word, heardPart: heard.slice(word.length) }];
  }

  const prefix = commonPrefix(word, heard);
  const room = Math.min(word.length, heard.length) - prefix;
  const suffix = Math.min(
    commonPrefix([...word].reverse().join(''), [...heard].reverse().join('')),
    room,
  );
  const start = prefix;
  const end = word.length - suffix;
  const expectedPart = word.slice(start, end);
  const heardPart = heard.slice(start, heard.length - suffix);
  const issues: SpokenIssue[] = [];

  if (start === 0) {
    const initial = Math.max(1, /^[^aeiouy]*/.exec(word)![0].length);
    const heardInitial = Math.max(1, /^[^aeiouy]*/.exec(heard)![0].length);
    issues.push({
      kind: 'wrong_initial',
      word,
      range: [0, initial],
      expectedPart: word.slice(0, initial),
      heardPart: heard.slice(0, heardInitial),
      sound:
        FINAL_GRAPHEMES.find(([grapheme]) => grapheme === word.slice(0, initial))?.[1] ?? undefined,
    });
    if (end <= initial) return issues;
  }

  // Đoạn sai chạm tới phụ âm cuối (kể cả `e` câm như five, fife) thì là lỗi âm cuối.
  if (final && end > final.start) {
    const from = Math.max(final.start, start);
    issues.push({
      kind: 'wrong_final',
      word,
      range: [final.start, word.length],
      expectedPart: word.slice(final.start),
      heardPart: heard.slice(from, heard.length - (word.length - end)) || heard.slice(-1),
      sound,
    });
    if (from <= start) return issues;
  }

  const midStart = start === 0 ? issues[0]!.range![1] : start;
  const midEnd = final && end > final.start ? final.start : end;
  if (midEnd > midStart) {
    const part = word.slice(midStart, midEnd);
    const heardMid = heard.slice(
      midStart,
      Math.max(midStart, heard.length - (word.length - midEnd)),
    );
    issues.push({
      kind: heardMid ? 'wrong_middle' : 'missing_middle',
      word,
      range: [midStart, midEnd],
      expectedPart: part,
      heardPart: heardMid,
      vowel: VOWELS.test(part),
    });
  }
  return issues.length > 0
    ? issues
    : [{ kind: 'wrong_middle', word, range: [start, end], expectedPart, heardPart }];
}

type Step =
  | { kind: 'same' | 'sub'; word: string; heard: string }
  | { kind: 'del'; word: string }
  | {
      kind: 'ins';
      heard: string;
    };

/** Căn từng từ của câu cần đọc với câu nghe được (sửa ít nhất), để biết thiếu, thừa hay sai từ nào. */
function alignWords(expected: string[], heard: string[]): Step[] {
  const rows = expected.length;
  const cols = heard.length;
  const cost = (a: string, b: string) =>
    a === b ? 0 : Math.min(1, levenshteinDistance(a, b) / Math.max(a.length, b.length) + 0.3);
  const d = Array.from({ length: rows + 1 }, (_, i) =>
    Array.from({ length: cols + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)),
  );
  for (let i = 1; i <= rows; i += 1) {
    for (let j = 1; j <= cols; j += 1) {
      d[i]![j] = Math.min(
        d[i - 1]![j]! + 1,
        d[i]![j - 1]! + 1,
        d[i - 1]![j - 1]! + cost(expected[i - 1]!, heard[j - 1]!),
      );
    }
  }
  const steps: Step[] = [];
  let i = rows;
  let j = cols;
  while (i > 0 || j > 0) {
    const word = expected[i - 1];
    const said = heard[j - 1];
    if (i > 0 && j > 0 && d[i]![j] === d[i - 1]![j - 1]! + cost(word!, said!)) {
      steps.push({ kind: word === said ? 'same' : 'sub', word: word!, heard: said! });
      i -= 1;
      j -= 1;
    } else if (i > 0 && d[i]![j] === d[i - 1]![j]! + 1) {
      steps.push({ kind: 'del', word: word! });
      i -= 1;
    } else {
      steps.push({ kind: 'ins', heard: said! });
      j -= 1;
    }
  }
  return steps.reverse();
}

/**
 * Chấm và chỉ ra chỗ đọc sai để học sinh biết sửa: thiếu, thừa hay sai từ nào; trong từ sai ở
 * âm đầu, nguyên âm giữa hay âm cuối. `phonetic` (IPA của thẻ) giúp gọi đúng âm cuối.
 * Máy nhận dạng chỉ trả chữ nên đây là suy luận từ cách viết, không phải chấm từng âm.
 */
export function analyzeSpokenText(
  expected: string,
  heard: string,
  phonetic?: string,
): SpokenFeedback {
  const said = plain(heard);
  const { isCorrect } = gradeSpokenText(expected, heard);
  const candidates = plainCandidates(expected);
  if (isCorrect) {
    const sameSpelling = candidates.some(
      (candidate) => said === candidate || ` ${said} `.includes(` ${candidate} `),
    );
    return {
      isCorrect,
      issues:
        sameSpelling || !said
          ? []
          : [{ kind: 'same_sound', word: plain(expected), heardPart: said }],
    };
  }
  if (!said || candidates.length === 0) return { isCorrect, issues: [] };

  const target = candidates.reduce((best, candidate) =>
    levenshteinDistance(candidate, said) < levenshteinDistance(best, said) ? candidate : best,
  );
  const words = target.split(' ');
  const steps = alignWords(words, said.split(' '));
  const lastWord = words.at(-1);
  const ipaFinal = phonetic && words.length === 1 ? finalSoundFromIpa(phonetic) : undefined;

  const issues: SpokenIssue[] = [];
  for (const step of steps) {
    if (step.kind === 'del') issues.push({ kind: 'missing_word', word: step.word });
    else if (step.kind === 'ins') {
      if (!ARTICLES.has(step.heard)) issues.push({ kind: 'extra_word', word: step.heard });
    } else if (step.kind === 'sub') {
      issues.push(
        ...analyzeWord(step.word, step.heard, step.word === lastWord ? ipaFinal : undefined),
      );
    }
  }
  return { isCorrect, issues };
}

/** Âm cuối người Việt đọc đúng máy vẫn hay ghi lệch: nghe lệch thì vẫn cho qua, mất hẳn thì không. */
const LENIENT_FINALS = new Set<SoundKey>(['th', 'dh', 'g']);

/**
 * Cặp phụ âm cùng khẩu hình, chỉ khác rung cổ họng hay bật hơi (b/p, d/t, g/k...). Máy nhận dạng
 * đoán một từ đứng lẻ rất hay lẫn hai âm trong cặp nên lệch kiểu này chưa đủ để kết luận đọc sai.
 */
const VOICING_PAIRS: [RegExp, RegExp][] = [
  [/^p+e?$/, /^b+e?$/],
  [/^t+e?$/, /^d+e?$/],
  [/^(c|k|ck|ke|que)$/, /^(g+|gue)$/],
  [/^(f+|fe|ph|gh)$/, /^ve?$/],
  [/^(s+|se|ce)$/, /^(z+|ze)$/],
  [/^(ch|tch)$/, /^(j|g|ge|dge)$/],
];

function isVoicingSlip({ kind, expectedPart = '', heardPart = '' }: SpokenIssue): boolean {
  return (
    (kind === 'wrong_initial' || kind === 'wrong_final') &&
    VOICING_PAIRS.some(
      ([voiceless, voiced]) =>
        (voiceless.test(expectedPart) && voiced.test(heardPart)) ||
        (voiced.test(expectedPart) && voiceless.test(heardPart)),
    )
  );
}

/** Lỗi rõ ràng ở phương án đầu, không được lấy phương án sau để bỏ qua. */
function blocksOtherGuess(issue: SpokenIssue): boolean {
  const { kind, sound } = issue;
  if (kind === 'wrong_final') {
    return !isVoicingSlip(issue) && (!sound || !LENIENT_FINALS.has(sound));
  }
  return (
    kind === 'missing_final' ||
    kind === 'extra_final' ||
    kind === 'missing_word' ||
    kind === 'extra_word'
  );
}

/** Số phương án đầu đủ tin để tính đúng; các phương án sau chỉ đủ để cho nói lại. */
const TRUSTED_GUESSES = 5;

export interface SpokenVerdict {
  /** `unclear`: máy còn phân vân, nên cho nói lại thay vì chấm sai. */
  verdict: 'correct' | 'unclear' | 'wrong';
  /** Câu đem chấm và gửi lên server. */
  value: string;
}

/**
 * Kết luận từ mọi phương án máy nhận dạng đưa ra (câu chắc nhất đứng đầu):
 * - Câu đầu đúng, hoặc một trong các phương án đáng tin đúng mà câu đầu không cho thấy mất, thừa
 *   hay sai hẳn âm cuối (cat thành cap, mouth thành mout): đúng.
 * - Từ cần đọc có trong danh sách nhưng câu đầu có lỗi rõ, hoặc chỉ lệch một cặp âm máy hay lẫn
 *   (pear, bear): chưa rõ.
 * - Còn lại: sai.
 */
export function judgeSpokenTranscripts(
  expected: string,
  transcripts: string[],
  phonetic?: string,
): SpokenVerdict {
  const [first = ''] = transcripts;
  const { isCorrect, issues } = analyzeSpokenText(expected, first, phonetic);
  if (isCorrect) return { verdict: 'correct', value: first };

  const match = transcripts.findIndex((text) => gradeSpokenText(expected, text).isCorrect);
  if (match > 0 && match < TRUSTED_GUESSES && !issues.some(blocksOtherGuess)) {
    return { verdict: 'correct', value: transcripts[match]! };
  }
  const [only] = issues;
  const unclear = match > 0 || (issues.length === 1 && only !== undefined && isVoicingSlip(only));
  return { verdict: unclear ? 'unclear' : 'wrong', value: first };
}
