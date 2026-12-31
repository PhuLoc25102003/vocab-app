import type { GradeResult } from './types';

const CURLY_APOSTROPHES = /[‘’]/g;
const WHITESPACE_RUN = /\s+/g;

/**
 * Đưa đáp án về một dạng để so sánh. Không dùng `toLocaleLowerCase` vì kết quả phụ
 * thuộc ngôn ngữ của máy, web và API có thể chấm khác nhau. Dấu tiếng Việt được giữ
 * nguyên, NFC chỉ gộp các cách gõ khác nhau của cùng một chữ.
 */
export function normalizeAnswer(value: string): string {
  return foldForeignLetters(
    value
      .toLowerCase()
      .normalize('NFC')
      .replace(CURLY_APOSTROPHES, "'")
      .replace(CURLY_QUOTES, '"')
      .replace(DASHES, '-')
      .replace(ELLIPSIS, '...')
      .replace(WHITESPACE_RUN, ' ')
      .trim(),
  );
}

const CURLY_QUOTES = /[“”„«»]/g;
const DASHES = /[‐‑‒–—―−]/g;
const ELLIPSIS = /…/g;
const PUNCTUATION_OR_SYMBOL = /[\p{P}\p{S}]/gu;
/** Chữ cái tiếng Việt (kể cả có dấu): giữ nguyên khi chấm, vì gõ sai dấu là sai từ. */
const VIETNAMESE_LETTER =
  /[a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/;
const LIGATURES: Record<string, string> = { ß: 'ss', æ: 'ae', œ: 'oe', ø: 'o', ł: 'l', ı: 'i' };

/**
 * Chữ Latin có dấu không có trên bàn phím Việt hay Anh (ñ, ü, ç, ï, å...) quy về chữ gốc,
 * để `naïve` gõ `naive` vẫn đúng. Chữ tiếng Việt và chữ không phải Latin giữ nguyên.
 */
function foldForeignLetters(text: string): string {
  return [...text]
    .map((char) => {
      if (VIETNAMESE_LETTER.test(char) || !/\p{L}/u.test(char)) return char;
      const ligature = LIGATURES[char];
      if (ligature) return ligature;
      const base = char.normalize('NFD').replace(/\p{M}/gu, '');
      return /^[a-z]$/.test(base) ? base : char;
    })
    .join('');
}

/** Bỏ dấu câu và ký hiệu, gộp khoảng trắng. */
function stripPunctuation(text: string): string {
  return text.replace(PUNCTUATION_OR_SYMBOL, ' ').replace(WHITESPACE_RUN, ' ').trim();
}

/**
 * Chấm đáp án gõ. Học sinh không phải gõ dấu câu hay ký hiệu của đáp án (`o'clock`, `e-mail`,
 * `U.S.`, `…`): bỏ chúng ở cả hai bên rồi so; đáp án có dấu câu thì cũng bỏ qua khoảng trắng
 * thay cho dấu đó (`well-known` gõ `wellknown` hay `well known` đều đúng).
 */
export function gradeText(expected: string, value: string): GradeResult {
  const answer = normalizeAnswer(value);
  const target = normalizeAnswer(expected);
  if (answer.length === 0) return { isCorrect: false, expected };
  if (answer === target) return { isCorrect: true, expected };

  const bareTarget = stripPunctuation(target);
  if (!bareTarget) return { isCorrect: false, expected };
  const bareAnswer = stripPunctuation(answer);
  const isCorrect =
    bareAnswer === bareTarget ||
    (bareTarget !== target && bareAnswer.replace(/ /g, '') === bareTarget.replace(/ /g, ''));
  return { isCorrect, expected };
}

/** Tính khoảng cách Damerau-Levenshtein giữa hai chuỗi (hỗ trợ cả hoán vị ký tự liền kề như er <-> re) */
export function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  const d: number[][] = [];
  for (let i = 0; i <= a.length; i++) {
    d[i] = [i];
  }
  for (let j = 0; j <= b.length; j++) {
    d[0]![j] = j;
  }

  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i]![j] = Math.min(
        d[i - 1]![j]! + 1, // deletion
        d[i]![j - 1]! + 1, // insertion
        d[i - 1]![j - 1]! + cost, // substitution
      );
      // Damerau transposition (hoán vị 2 ký tự liền nhau)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i]![j] = Math.min(d[i]![j]!, d[i - 2]![j - 2]! + 1);
      }
    }
  }
  return d[a.length]![b.length]!;
}

/**
 * Chuẩn hoá văn bản thu âm cho luyện nói:
 * - Bỏ mọi dấu chấm câu cuối câu (. , ! ? : ; " ' - ~) do bộ nhận diện giọng nói tự gán
 * - Chuyển chữ thường, NFC, gộp khoảng trắng
 */
export function normalizeSpokenText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFC')
    .replace(/(?<=\d)\s*%/g, ' percent')
    .replace(/^\s*%\s*$/, 'percent')
    .replace(/[.,/#!$%^&*;:{}=\-_`~()?"'“”‘’]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .map(canonicalSpokenToken)
    .join(' ');
}

const ONES = [
  'zero',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
  'eleven',
  'twelve',
  'thirteen',
  'fourteen',
  'fifteen',
  'sixteen',
  'seventeen',
  'eighteen',
  'nineteen',
];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

/** Máy nhận dạng hay trả số ("4", "12") thay cho chữ: đổi số 0 đến 100 về chữ tiếng Anh. */
function numberToWords(value: number): string {
  if (value < 20) return ONES[value]!;
  if (value === 100) return 'one hundred';
  const unit = value % 10;
  return unit === 0
    ? TENS[Math.floor(value / 10)]!
    : `${TENS[Math.floor(value / 10)]} ${ONES[unit]}`;
}

/**
 * Từ đồng âm tiếng Anh mà máy nhận dạng không phân biệt được khi chỉ nghe một từ:
 * đọc đúng "two" máy vẫn có thể ghi "to" hoặc "too". Mỗi nhóm quy về từ đầu tiên.
 */
const HOMOPHONE_GROUPS = [
  ['two', 'to', 'too'],
  ['four', 'for'],
  ['eight', 'ate'],
  ['one', 'won'],
  ['right', 'write'],
  ['see', 'sea', 'c'],
  ['buy', 'by', 'bye'],
  ['hear', 'here'],
  ['know', 'no'],
  ['new', 'knew'],
  ['sun', 'son'],
  ['meet', 'meat'],
  ['blue', 'blew'],
  ['flower', 'flour'],
  ['week', 'weak'],
  ['wait', 'weight'],
  ['pair', 'pear', 'pare'],
  ['male', 'mail'],
  ['road', 'rode'],
  ['hour', 'our'],
  ['there', 'their'],
  ['tail', 'tale'],
  ['sale', 'sail'],
  ['piece', 'peace'],
  ['plane', 'plain'],
  ['whole', 'hole'],
  ['bear', 'bare'],
  ['deer', 'dear'],
  ['night', 'knight'],
  ['eye', 'i', 'aye'],
  ['be', 'bee', 'b'],
  ['wear', 'where'],
  ['would', 'wood'],
  ['made', 'maid'],
  ['steal', 'steel'],
  ['grey', 'gray'],
  ['flea', 'flee'],
  ['high', 'hi'],
  ['nose', 'knows'],
  ['allowed', 'aloud'],
  ['principal', 'principle'],
  ['stair', 'stare'],
  ['hair', 'hare'],
  ['sight', 'site', 'cite'],
  ['die', 'dye'],
  ['toe', 'tow'],
  ['main', 'mane'],
  ['pail', 'pale'],
  ['break', 'brake'],
  ['great', 'grate'],
  ['which', 'witch'],
  ['cell', 'sell'],
  ['cent', 'sent', 'scent'],
  ['whale', 'wail'],
  ['so', 'sew'],
  ['board', 'bored'],
  ['dew', 'due'],
  ['fair', 'fare'],
  ['heal', 'heel'],
  ['hall', 'haul'],
  ['idle', 'idol'],
  ['pain', 'pane'],
  ['peak', 'peek'],
  ['rain', 'reign'],
  ['role', 'roll'],
  ['root', 'route'],
  ['seam', 'seem'],
  ['sole', 'soul'],
  ['steak', 'stake'],
  ['waist', 'waste'],
  ['war', 'wore'],
  ['threw', 'through'],
  ['past', 'passed'],
  ['weather', 'whether'],
  ['wrap', 'rap'],
  ['not', 'knot'],
  ['pray', 'prey'],
  ['air', 'heir'],
  ['sweet', 'suite'],
  ['ring', 'wring'],
  ['beach', 'beech'],
  ['berry', 'bury'],
  ['cereal', 'serial'],
  ['mum', 'mom'],
  ['okay', 'ok'],
  ['mister', 'mr'],
  ['doctor', 'dr'],
  ['first', '1st'],
  ['second', '2nd'],
  ['third', '3rd'],
  // Từ ngắn đọc y như tên chữ cái: nói đúng "pea", "tea" máy thường ghi "P", "T".
  ['pea', 'pee', 'p'],
  ['tea', 'tee', 't'],
  ['you', 'u'],
  ['are', 'r'],
  ['why', 'y'],
  ['oh', 'owe', 'o'],
  ['queue', 'cue', 'q'],
  ['jay', 'j'],
  ['ex', 'x'],
  ['ball', 'bawl'],
  ['bread', 'bred'],
  ['beat', 'beet'],
  ['bite', 'byte'],
  ['base', 'bass'],
  ['boy', 'buoy'],
  ['boulder', 'bolder'],
  ['birth', 'berth'],
  ['build', 'billed'],
  ['band', 'banned'],
  ['pie', 'pi'],
  ['pause', 'paws'],
  ['pole', 'poll'],
  ['poor', 'pour', 'pore'],
  ['peel', 'peal'],
  ['plum', 'plumb'],
  ['patience', 'patients'],
  ['presence', 'presents'],
  ['prince', 'prints'],
  ['profit', 'prophet'],
  ['time', 'thyme'],
  ['tide', 'tied'],
  ['team', 'teem'],
  ['tax', 'tacks'],
  ['check', 'cheque'],
  ['tire', 'tyre'],
  ['curb', 'kerb'],
  ['jewelry', 'jewellery'],
  ['pajamas', 'pyjamas'],
  ['story', 'storey'],
  ['practice', 'practise'],
  ['choose', 'chews'],
  ['course', 'coarse'],
  ['cruise', 'crews'],
  ['days', 'daze'],
  ['draft', 'draught'],
  ['find', 'fined'],
  ['fur', 'fir'],
  ['guest', 'guessed'],
  ['gym', 'jim'],
  ['him', 'hymn'],
  ['horse', 'hoarse'],
  ['key', 'quay'],
  ['lesson', 'lessen'],
  ['loan', 'lone'],
  ['missed', 'mist'],
  ['morning', 'mourning'],
  ['muscle', 'mussel'],
  ['none', 'nun'],
  ['or', 'oar', 'ore'],
  ['rose', 'rows'],
  ['scene', 'seen'],
  ['shoe', 'shoo'],
  ['some', 'sum'],
  ['soar', 'sore'],
  ['stationery', 'stationary'],
  ['throne', 'thrown'],
  ['vein', 'vain', 'vane'],
  ['warn', 'worn'],
  ['way', 'weigh'],
  ['wine', 'whine'],
  ['yolk', 'yoke'],
];
const HOMOPHONES = new Map(
  HOMOPHONE_GROUPS.flatMap((group) => group.map((word) => [word, group[0]!] as const)),
);

function canonicalSpokenToken(token: string): string {
  if (/^\d{1,3}$/.test(token) && Number(token) <= 100) {
    return numberToWords(Number(token))
      .split(' ')
      .map((word) => HOMOPHONES.get(word) ?? word)
      .join(' ');
  }
  return HOMOPHONES.get(token) ?? token;
}

const compactText = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFC')
    .replace(/[^\p{L}\p{N}]/gu, '');

/**
 * Biến thể chính tả Anh-Anh và Anh-Mỹ đọc như nhau, quy cả hai phía về một dạng:
 * colour/color, theatre/theater, organise/organize, analyse/analyze, travelled/traveled, catalogue/catalog.
 */
function spellingKey(text: string): string {
  return text
    .split(' ')
    .map((word) =>
      word
        .replace(/(?<=\w{3})our(s?)$/, 'or$1')
        .replace(/(?<=\w[^aeiou])re(s?)$/, 'er$1')
        .replace(/(?<=\w)is(e|ed|es|ing|ation|ations)$/, 'iz$1')
        .replace(/(?<=\w)ys(e|ed|es|ing)$/, 'yz$1')
        .replace(/(?<=\w{3}e)ll(ed|ing|er|ers)$/, 'l$1')
        .replace(/(?<=\w)ogue$/, 'og'),
    )
    .join(' ');
}

/** Tách các phương án hợp lệ từ expected (xử lý ngoặc đơn, gạch chéo) */
export function extractSpokenCandidates(expected: string): string[] {
  const norm = normalizeSpokenText(expected);
  const candidates = new Set<string>();
  if (norm) {
    candidates.add(norm);
  }

  // Tách theo gạch chéo "autumn / fall" -> ["autumn", "fall"]
  if (expected.includes('/')) {
    expected.split('/').forEach((part) => {
      const clean = normalizeSpokenText(part);
      if (clean) candidates.add(clean);
    });
  }

  // Tách cụm trong ngoặc: "(to) swim" -> "swim", "to swim"; "autumn (fall)" -> "autumn", "fall"
  const withoutParens = expected.replace(/\([^)]*\)/g, ' ').trim();
  const cleanWithout = normalizeSpokenText(withoutParens);
  if (cleanWithout) {
    candidates.add(cleanWithout);
  }

  const parenMatches = expected.match(/\(([^)]+)\)/g);
  if (parenMatches) {
    for (const match of parenMatches) {
      const inside = normalizeSpokenText(match.slice(1, -1));
      if (inside) candidates.add(inside);
    }
  }

  // Bỏ chỗ trống `sb`, `sth` ("give up sth" nói "give up") và `to` của động từ ("to swim" nói "swim").
  for (const cand of Array.from(candidates)) {
    const loose = dropSpokenFillers(cand);
    if (loose) candidates.add(loose);
  }
  if (/^\s*to\s+\S/i.test(expected)) {
    const bare = normalizeSpokenText(expected.replace(/^\s*to\s+/i, ''));
    if (bare) candidates.add(bare);
  }

  return Array.from(candidates);
}

/** Chỗ trống trong cụm từ điển, người học không đọc ra. */
const SPOKEN_PLACEHOLDERS = new Set([
  'sb',
  'sth',
  'smb',
  'smth',
  'sbd',
  'st',
  'someone',
  'somebody',
  'something',
]);

/** Bỏ chỗ trống (kể cả sở hữu `sb's`) khỏi cụm nhiều từ. Từ đơn như "something" giữ nguyên. */
function dropSpokenFillers(candidate: string): string {
  const tokens = candidate.split(' ');
  if (tokens.length < 2) return '';
  const kept = tokens.filter(
    (token, index) =>
      !SPOKEN_PLACEHOLDERS.has(token) &&
      !(token === 's' && SPOKEN_PLACEHOLDERS.has(tokens[index - 1] ?? '')),
  );
  return kept.length > 0 && kept.length < tokens.length ? kept.join(' ') : '';
}

/**
 * Chấm bài nói theo chữ máy nhận dạng được, chỉ bỏ qua khác biệt về cách viết, không bỏ qua khác biệt về âm:
 * 1. Khớp chính xác với từ gốc hoặc phương án trích xuất (ngoặc, gạch chéo), kể cả từ đồng âm.
 * 2. Khớp cụm từ: người nói nói cả cụm hoặc mạo từ ("an apple", "the cat") mà từ đích nằm trọn vẹn trong đó.
 * 3. Từ ghép viết liền hay tách (e-mail, email); chính tả Anh-Anh và Anh-Mỹ (colour, color).
 * 4. Từ dài từ 8 chữ, máy ghi lệch một chữ ở giữa từ; đầu và cuối từ phải khớp.
 */
export function gradeSpokenText(expected: string, value: string): GradeResult {
  const spoken = normalizeSpokenText(value);
  if (!spoken) {
    return { isCorrect: false, expected };
  }

  const candidates = extractSpokenCandidates(expected);
  if (candidates.length === 0) {
    return { isCorrect: false, expected };
  }

  // Từ ghép viết liền, tách hay có gạch nối đọc như nhau (e-mail, email; web site, website).
  // So trên chữ gốc, trước khi quy từ đồng âm ("mail" thành "male").
  if (compactText(value) === compactText(expected)) {
    return { isCorrect: true, expected };
  }

  for (const cand of candidates) {
    // 1. Khớp tuyệt đối sau chuẩn hoá
    if (spoken === cand) {
      return { isCorrect: true, expected };
    }

    // 2. Chứa từ đích trọn vẹn (Token containment) - ví dụ "an apple" cho "apple"
    const spokenTokens = spoken.split(' ');
    const candTokens = cand.split(' ');
    if (candTokens.length === 1 && spokenTokens.includes(cand)) {
      return { isCorrect: true, expected };
    }
    if (candTokens.length > 1 && spoken.includes(cand)) {
      return { isCorrect: true, expected };
    }

    // Không đánh đồng số ít và số nhiều (ví dụ apple vs apples, cat vs cats, box vs boxes)
    if (
      spoken === `${cand}s` ||
      spoken === `${cand}es` ||
      cand === `${spoken}s` ||
      cand === `${spoken}es`
    ) {
      continue;
    }

    // 3. Chính tả Anh-Anh và Anh-Mỹ đọc như nhau.
    if (spellingKey(spoken) === spellingKey(cand)) {
      return { isCorrect: true, expected };
    }

    // 4. Máy ghi lệch một chữ ở giữa từ dài (pronounciation). Đầu và hai chữ cuối phải giữ nguyên:
    // đọc sai hay mất âm cuối (mouth thành mout, cat thành cap) là lỗi phát âm thật, không cho qua.
    const maxLen = Math.max(spoken.length, cand.length);
    if (
      maxLen >= 8 &&
      levenshteinDistance(spoken, cand) <= 1 &&
      spoken[0] === cand[0] &&
      spoken.slice(-2) === cand.slice(-2)
    ) {
      return { isCorrect: true, expected };
    }
  }

  return { isCorrect: false, expected };
}
