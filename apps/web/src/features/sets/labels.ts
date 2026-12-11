/** Ngôn ngữ có sẵn trong ô chọn; tên hiển thị ở `sets:languages.<mã>`. */
export const LANGUAGE_CODES = ['en', 'vi', 'ja', 'ko', 'zh', 'fr', 'de', 'es'] as const;

/** Các chế độ theo đúng thứ tự lộ trình học từ dễ đến khó (trái qua phải, trên xuống dưới); tên và gợi ý ở `sets:modes.<slug>`. */
export const STUDY_ENTRIES = [
  { slug: 'flashcard' },
  { slug: 'mcq' },
  { slug: 'match' },
  { slug: 'learn' },
  { slug: 'write' },
  { slug: 'dictation' },
  { slug: 'cloze' },
  { slug: 'speak' },
  { slug: 'sentence' },
  { slug: 'test' },
  { slug: 'word_rain' },
] as const;
