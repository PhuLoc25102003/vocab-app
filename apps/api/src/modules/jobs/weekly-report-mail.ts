import type { WeeklyReport } from '@vocab/shared';
import { escapeHtml, renderMailLayout, type MailItem } from '../../infrastructure/mail/mail-layout';
import type { MailMessage } from '../../infrastructure/mail/mailer';

export interface WeeklyReportMailInput {
  to: string;
  displayName: string;
  locale: 'vi' | 'en';
  report: Pick<WeeklyReport, 'weekStart' | 'weekEnd' | 'totals' | 'previous' | 'hardWordCount'>;
  webOrigin: string;
  unsubscribeToken: string;
}

interface Copy {
  subject: (words: number) => string;
  greeting: (name: string) => string;
  heading: (range: string) => string;
  words: { title: string; caption: string };
  delta: (diff: number) => string;
  firstWeek: string;
  newWords: { title: string; detail: string; caption: string };
  days: { title: string; detail: (minutes: number) => string; caption: string };
  xp: { title: string; detail: (accuracy: number) => string; caption: string };
  hard: { title: string; detail: string; caption: string };
  cta: string;
  signOff: string;
  footer: string;
  unsubscribe: string;
}

const VI: Copy = {
  subject: (words) => `📊 Tuần này bạn đã học ${words} từ`,
  greeting: (name) => `Chào ${name} 👋`,
  heading: (range) => `Báo cáo tuần ${range}`,
  words: { title: 'Từ đã học', caption: 'từ' },
  delta: (diff) =>
    diff > 0
      ? `Nhiều hơn tuần trước ${diff} từ, giỏi lắm!`
      : diff < 0
        ? `Ít hơn tuần trước ${-diff} từ, tuần sau cố thêm chút nhé.`
        : 'Bằng tuần trước, giữ nhịp này nhé.',
  firstWeek: 'Tuần đầu tiên của bạn, khởi đầu tốt lắm!',
  newWords: { title: 'Từ mới', detail: 'Lần đầu bạn học các từ này.', caption: 'từ' },
  days: {
    title: 'Ngày có học',
    detail: (minutes) => `Khoảng ${minutes} phút học trong tuần.`,
    caption: '/ 7 ngày',
  },
  xp: {
    title: 'XP kiếm được',
    detail: (accuracy) => `Trả lời đúng ${accuracy}% số câu.`,
    caption: 'XP',
  },
  hard: {
    title: 'Từ hay sai cần ôn',
    detail: 'Ôn bằng Luyện viết ở trang Ôn hôm nay để nhớ chắc.',
    caption: 'từ',
  },
  cta: 'Xem báo cáo đầy đủ',
  signOff: 'Hẹn gặp bạn tuần sau!\nNhớ Từ',
  footer: 'Bạn nhận mail này vì đã bật báo cáo tuần.',
  unsubscribe: 'Huỷ nhận mail từ Nhớ Từ',
};

const EN: Copy = {
  subject: (words) => `📊 You studied ${words} words this week`,
  greeting: (name) => `Hi ${name} 👋`,
  heading: (range) => `Your week ${range}`,
  words: { title: 'Words studied', caption: 'words' },
  delta: (diff) =>
    diff > 0
      ? `${diff} more than last week, great work!`
      : diff < 0
        ? `${-diff} fewer than last week, push a little more next week.`
        : 'Same as last week, keep it up.',
  firstWeek: 'Your first week, a great start!',
  newWords: {
    title: 'New words',
    detail: 'Words you studied for the first time.',
    caption: 'words',
  },
  days: {
    title: 'Days studied',
    detail: (minutes) => `About ${minutes} minutes of study this week.`,
    caption: '/ 7 days',
  },
  xp: {
    title: 'XP earned',
    detail: (accuracy) => `${accuracy}% of your answers were right.`,
    caption: 'XP',
  },
  hard: {
    title: 'Tricky words to practise',
    detail: 'Practise them in Write on the Review page to remember them for good.',
    caption: 'words',
  },
  cta: 'See the full report',
  signOff: 'See you next week!\nNhớ Từ',
  footer: 'You get this email because weekly reports are on.',
  unsubscribe: 'Unsubscribe from Nhớ Từ emails',
};

/** Mail báo cáo tuần: số từ đã học so với tuần trước, từ mới, ngày học, XP và từ cần ôn. */
export function buildWeeklyReportMail(input: WeeklyReportMailInput): MailMessage {
  const copy = input.locale === 'en' ? EN : VI;
  const { totals, previous, hardWordCount } = input.report;
  // Ngày/tháng ghép tay: định dạng `vi-VN` của Intl khác nhau giữa các bản Node.
  const date = (day: string) => `${day.slice(8, 10)}/${day.slice(5, 7)}`;
  const range = `${date(input.report.weekStart)}–${date(input.report.weekEnd)}`;
  const accuracy = totals.answers ? Math.round((totals.correct / totals.answers) * 100) : 0;
  const hasPrevious = previous.answers > 0;

  const items: MailItem[] = [
    {
      tone: 'primary',
      icon: '📚',
      title: copy.words.title,
      detail: hasPrevious ? copy.delta(totals.words - previous.words) : copy.firstWeek,
      stat: { value: String(totals.words), caption: copy.words.caption },
    },
    {
      tone: 'success',
      icon: '✨',
      title: copy.newWords.title,
      detail: copy.newWords.detail,
      stat: { value: String(totals.newWords), caption: copy.newWords.caption },
    },
    {
      tone: 'streak',
      icon: '🔥',
      title: copy.days.title,
      detail: copy.days.detail(totals.minutes),
      stat: { value: String(totals.studyDays), caption: copy.days.caption },
    },
    {
      tone: 'primary',
      icon: '⭐',
      title: copy.xp.title,
      detail: copy.xp.detail(accuracy),
      stat: { value: String(totals.xp), caption: copy.xp.caption },
    },
  ];
  if (hardWordCount > 0) {
    items.push({
      tone: 'danger',
      icon: '🎯',
      title: copy.hard.title,
      detail: copy.hard.detail,
      stat: { value: String(hardWordCount), caption: copy.hard.caption },
    });
  }

  const reportLink = `${input.webOrigin}/report`;
  const unsubscribeLink = `${input.webOrigin}/unsubscribe?token=${encodeURIComponent(input.unsubscribeToken)}`;
  const greeting = copy.greeting(input.displayName);
  const heading = copy.heading(range);
  const summary = items.map(
    ({ title, stat }) => `${title}: ${stat?.value ?? ''} ${stat?.caption ?? ''}`,
  );

  const text = [
    greeting,
    '',
    heading,
    '',
    ...summary.map((line) => `- ${line.trim()}`),
    '',
    `${copy.cta}: ${reportLink}`,
    '',
    copy.signOff,
    '',
    `${copy.footer} ${copy.unsubscribe}: ${unsubscribeLink}`,
  ].join('\n');

  const html = renderMailLayout({
    lang: input.locale,
    webOrigin: input.webOrigin,
    preheader: summary.join(' · '),
    greeting,
    heading,
    items,
    cta: { label: copy.cta, href: reportLink },
    signOff: copy.signOff,
    footerHtml: `${escapeHtml(copy.footer)}<br><a href="${escapeHtml(unsubscribeLink)}" style="color:inherit;text-decoration:underline">${escapeHtml(copy.unsubscribe)}</a>`,
  });
  return { to: input.to, subject: copy.subject(totals.words), text, html };
}
