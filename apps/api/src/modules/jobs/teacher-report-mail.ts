import type { AttentionReason } from '@vocab/shared';
import { escapeHtml, renderMailLayout, type MailItem } from '../../infrastructure/mail/mail-layout';
import type { MailMessage } from '../../infrastructure/mail/mailer';

/** Số em cần chú ý nêu tên trong mail cho mỗi lớp; còn lại xem trên web. */
export const TEACHER_MAIL_NAMES = 3;

export interface TeacherClassSummary {
  id: string;
  name: string;
  students: number;
  /** Phần trăm bài đã nộp trên bài tới hạn trong tuần; `null` khi tuần không có bài tới hạn. */
  handInRate: number | null;
  medianActiveDays: number;
  attentionCount: number;
  attention: { displayName: string; reasons: AttentionReason[] }[];
}

export interface TeacherReportMailInput {
  to: string;
  displayName: string;
  locale: 'vi' | 'en';
  weekStart: string;
  weekEnd: string;
  classes: TeacherClassSummary[];
  webOrigin: string;
  unsubscribeToken: string;
}

const VI = {
  subject: (count: number) =>
    count ? `📋 ${count} học sinh cần chú ý tuần này` : '📋 Báo cáo lớp tuần này: các em học đều',
  greeting: (name: string) => `Chào ${name} 👋`,
  heading: (range: string) => `Báo cáo lớp tuần ${range}`,
  handIn: (rate: number | null) =>
    rate === null ? 'Tuần này không có bài tới hạn' : `Nộp ${rate}% bài`,
  days: (median: number) => `ngày học trung vị ${median}/7`,
  noAttention: 'Không có em nào cần chú ý.',
  more: (count: number) => `và ${count} em khác`,
  caption: 'em cần chú ý',
  reason: (reason: AttentionReason) => {
    if (reason.kind === 'missed') return `bỏ lỡ ${reason.missed}/${reason.due} bài`;
    if (reason.kind === 'lowDays') return `học ${reason.activeDays}/${reason.eligibleDays} ngày`;
    return `${reason.days} ngày không học`;
  },
  cta: 'Mở báo cáo lớp',
  signOff: 'Chúc thầy cô một tuần dạy tốt!\nNhớ Từ',
  footer: 'Bạn nhận mail này vì đang dạy lớp trên Nhớ Từ và bật báo cáo tuần.',
  unsubscribe: 'Huỷ nhận mail từ Nhớ Từ',
};

const EN: typeof VI = {
  subject: (count) =>
    count ? `📋 ${count} students need attention this week` : '📋 Class report: everyone kept up',
  greeting: (name) => `Hi ${name} 👋`,
  heading: (range) => `Class report ${range}`,
  handIn: (rate) => (rate === null ? 'No task was due this week' : `${rate}% of tasks handed in`),
  days: (median) => `median ${median}/7 study days`,
  noAttention: 'No student needs attention.',
  more: (count) => `and ${count} more`,
  caption: 'need attention',
  reason: (reason) => {
    if (reason.kind === 'missed') return `missed ${reason.missed}/${reason.due} tasks`;
    if (reason.kind === 'lowDays')
      return `studied ${reason.activeDays}/${reason.eligibleDays} days`;
    return `no study for ${reason.days} days`;
  },
  cta: 'Open the class report',
  signOff: 'Have a good teaching week!\nNhớ Từ',
  footer: 'You get this email because you teach a class on Nhớ Từ and weekly reports are on.',
  unsubscribe: 'Unsubscribe from Nhớ Từ emails',
};

/** Mail báo cáo lớp tuần cho giáo viên: mỗi lớp một mục, nêu tên vài em cần chú ý và lý do. */
export function buildTeacherReportMail(input: TeacherReportMailInput): MailMessage {
  const copy = input.locale === 'en' ? EN : VI;
  const date = (day: string) => `${day.slice(8, 10)}/${day.slice(5, 7)}`;
  const heading = copy.heading(`${date(input.weekStart)}–${date(input.weekEnd)}`);
  const greeting = copy.greeting(input.displayName);
  const total = input.classes.reduce((sum, item) => sum + item.attentionCount, 0);

  const describe = (item: TeacherClassSummary) => {
    const names = item.attention
      .slice(0, TEACHER_MAIL_NAMES)
      .map(({ displayName, reasons }) => `${displayName} (${reasons.map(copy.reason).join(', ')})`);
    const rest = item.attentionCount - names.length;
    const who = names.length
      ? `${names.join('; ')}${rest > 0 ? ` ${copy.more(rest)}` : ''}.`
      : copy.noAttention;
    return `${copy.handIn(item.handInRate)}, ${copy.days(item.medianActiveDays)}. ${who}`;
  };
  const items: MailItem[] = input.classes.map((item) => ({
    tone: item.attentionCount ? 'danger' : 'success',
    icon: item.attentionCount ? '⚠️' : '✅',
    title: item.name,
    detail: describe(item),
    stat: { value: String(item.attentionCount), caption: copy.caption },
  }));

  const link = (id: string) => `${input.webOrigin}/classes/${encodeURIComponent(id)}/report`;
  const [first] = input.classes;
  const ctaHref =
    input.classes.length === 1 && first ? link(first.id) : `${input.webOrigin}/classes`;
  const unsubscribeLink = `${input.webOrigin}/unsubscribe?token=${encodeURIComponent(input.unsubscribeToken)}`;

  const text = [
    greeting,
    '',
    heading,
    '',
    ...input.classes.map((item) => `- ${item.name}: ${describe(item)}\n  ${link(item.id)}`),
    '',
    copy.signOff,
    '',
    `${copy.footer} ${copy.unsubscribe}: ${unsubscribeLink}`,
  ].join('\n');

  const html = renderMailLayout({
    lang: input.locale,
    webOrigin: input.webOrigin,
    preheader: input.classes.map((item) => `${item.name}: ${item.attentionCount}`).join(' · '),
    greeting,
    heading,
    items,
    cta: { label: copy.cta, href: ctaHref },
    signOff: copy.signOff,
    footerHtml: `${escapeHtml(copy.footer)}<br><a href="${escapeHtml(unsubscribeLink)}" style="color:inherit;text-decoration:underline">${escapeHtml(copy.unsubscribe)}</a>`,
  });
  return { to: input.to, subject: copy.subject(total), text, html };
}
