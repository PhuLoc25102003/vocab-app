import type { SetCategory, SetLevel, SetTopic } from '@vocab/shared';

export interface CatalogTags {
  category: SetCategory;
  topic: SetTopic | null;
  level: SetLevel | null;
  grade: number | null;
  gradeMax: number | null;
  series: string | null;
  seriesOrder: number | null;
}

/** Chủ đề của từng bài trong sách, theo tên bài. */
const UNIT_TOPICS: Record<string, SetTopic> = {
  // Family and Friends 1
  'Hello!': 'school',
  "What's this?": 'school',
  'Playtime!': 'hobbies',
  'This is my nose!': 'body',
  "He's a hero!": 'jobs',
  "Where's the ball?": 'hobbies',
  "Billy's teddy!": 'family',
  'Are these his trousers?': 'clothes',
  "Where's Grandma?": 'home',
  'Lunchtime!': 'food',
  'A new friend!': 'family',
  'I like monkeys!': 'animals',
  'Dinnertime!': 'food',
  'Tidy up!': 'home',
  'Action Boy can run!': 'sports',
  "Let's play ball!": 'sports',
  // Tiếng Anh lớp 5
  'All about me!': 'family',
  'Our homes': 'home',
  'My foreign friends': 'culture',
  'Our free-time activities': 'hobbies',
  'My future job': 'jobs',
  'Our school rooms': 'school',
  'Favourite school activity': 'school',
  'In our classroom': 'school',
  'Our outdoor activities': 'sports',
  'Our school trip': 'places',
  'Family time': 'family',
  'Our Tet holiday': 'holidays',
  'Our special days': 'holidays',
  'Staying healthy': 'health',
  'Our health': 'health',
  'Seasons and the weather': 'weather',
  'Stories for children': 'culture',
  'Means of transport': 'transport',
  'Places of interest': 'places',
  'Our summer holidays': 'places',
  // Tiếng Anh lớp 6
  'My new school': 'school',
  'My house': 'home',
  'My friends': 'family',
  'My neighbourhood': 'places',
  'Natural wonders of Viet Nam': 'nature',
  Television: 'technology',
  'Sports and games': 'sports',
  'Cities of the world': 'places',
  'Our houses in the future': 'home',
  'Our greener world': 'environment',
  Robots: 'technology',
  // Tiếng Anh lớp 8
  'Leisure time': 'hobbies',
  'Life in the countryside': 'places',
  Teenagers: 'hobbies',
  'Ethnic groups of Viet Nam': 'culture',
  'Our customs and traditions': 'culture',
  Lifestyles: 'culture',
  'Environmental protection': 'environment',
  Shopping: 'places',
  'Natural disasters': 'nature',
  'Communication in future': 'technology',
  'Science and technology': 'technology',
  'Life on other planets': 'nature',
};

/** Bộ FUN FOR STARTERS: chủ đề theo tên bộ. */
const STARTERS_TOPICS: Record<string, SetTopic> = {
  Animal: 'animals',
  Body: 'body',
  Clothes: 'clothes',
  Colours: 'basics',
  'Core adjectives': 'basics',
  'Core verbs': 'basics',
  'Family & friends': 'family',
  'Food & drink': 'food',
  Home: 'home',
  Number: 'basics',
  'Places & directions': 'places',
  'Question words, pronouns & prepositions': 'basics',
  School: 'school',
  'Sports & leisure': 'sports',
  Time: 'basics',
  Toys: 'hobbies',
  Transport: 'transport',
  'Weather, work & world': 'weather',
};
const STARTERS_ORDER = Object.keys(STARTERS_TOPICS);

/** Khoảng lớp mặc định của giáo trình trung tâm. */
const CENTER_GRADES = {
  'Family and Friends 1': { grade: 1, gradeMax: 3 },
  'Fun for Starters': { grade: 2, gradeMax: 4 },
} as const;

const TEXTBOOK = /^Unit (\d+) (.+) Tiếng Anh lớp (\d+)$/;
const FAMILY_AND_FRIENDS = /^(?:Starter|Unit (\d+)) (.+) Family and Friends 1$/;
const STARTERS = /^(.+) FUN FOR STARTERS$/;
const FOUNDATION = /^(.+) nền tảng lớp (\d+)$/;
const UNIT_EXTRA = /Unit (\d+) lớp (\d+)/;

/**
 * Nhãn cho các bộ ADMIN đang có, suy từ tên bộ. Trả `null` khi tên không theo mẫu nào,
 * ví dụ bộ ôn riêng của giáo viên.
 */
export function tagsForTitle(title: string): CatalogTags | null {
  const textbook = TEXTBOOK.exec(title);
  if (textbook) {
    const [, unit, name, grade] = textbook as unknown as [string, string, string, string];
    return {
      category: 'TEXTBOOK',
      topic: UNIT_TOPICS[name] ?? null,
      level: null,
      grade: Number(grade),
      gradeMax: null,
      series: `Tiếng Anh lớp ${grade}`,
      seriesOrder: Number(unit),
    };
  }
  const friends = FAMILY_AND_FRIENDS.exec(title);
  if (friends) {
    const [, unit, name] = friends as unknown as [string, string | undefined, string];
    return {
      category: 'CENTER',
      topic: UNIT_TOPICS[name] ?? null,
      level: 'EASY',
      // Giáo trình trung tâm không theo lớp ở trường; sửa khoảng lớp trong form khi cần.
      ...CENTER_GRADES['Family and Friends 1'],
      series: 'Family and Friends 1',
      // Bài Starter đứng đầu sách.
      seriesOrder: unit ? Number(unit) + 1 : 1,
    };
  }
  const starters = STARTERS.exec(title);
  if (starters) {
    const name = starters[1] as string;
    const order = STARTERS_ORDER.indexOf(name);
    return {
      category: 'CENTER',
      topic: STARTERS_TOPICS[name] ?? null,
      level: 'EASY',
      ...CENTER_GRADES['Fun for Starters'],
      series: 'Fun for Starters',
      seriesOrder: order >= 0 ? order + 1 : null,
    };
  }
  const foundation = FOUNDATION.exec(title);
  if (foundation) {
    return {
      category: 'TOPIC',
      topic: 'basics',
      level: null,
      grade: Number(foundation[2]),
      gradeMax: null,
      series: `Nền tảng lớp ${foundation[2]}`,
      seriesOrder: null,
    };
  }
  const extra = UNIT_EXTRA.exec(title);
  if (extra && /bổ sung/i.test(title)) {
    return {
      category: 'TEXTBOOK',
      topic: null,
      level: null,
      grade: Number(extra[2]),
      gradeMax: null,
      series: null,
      seriesOrder: null,
    };
  }
  return null;
}
