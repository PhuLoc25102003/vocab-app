import { describe, expect, it } from 'vitest';
import { buildWeeklyReportMail } from '../src/modules/jobs/weekly-report-mail';

const totals = (words: number, answers = 10) => ({
  words,
  newWords: 4,
  answers,
  correct: 8,
  xp: 120,
  studyDays: 3,
  minutes: 25,
});
const base = {
  to: 'an@example.com',
  displayName: 'An',
  webOrigin: 'https://app.example.com',
  unsubscribeToken: 'tok/en',
};

describe('buildWeeklyReportMail', () => {
  it('ghi số từ, so với tuần trước, từ hay sai và link báo cáo', () => {
    const mail = buildWeeklyReportMail({
      ...base,
      locale: 'vi',
      report: {
        weekStart: '2026-11-23',
        weekEnd: '2026-11-29',
        totals: totals(12),
        previous: totals(9),
        hardWordCount: 5,
      },
    });
    expect(mail.subject).toBe('📊 Tuần này bạn đã học 12 từ');
    expect(mail.text).toContain('Báo cáo tuần 23/11–29/11');
    expect(mail.html).toContain('Nhiều hơn tuần trước 3 từ');
    expect(mail.html).toContain('Từ hay sai cần ôn');
    expect(mail.text).toContain('https://app.example.com/report');
    expect(mail.text).toContain('/unsubscribe?token=tok%2Fen');
  });

  it('tuần đầu không so sánh, không có từ hay sai thì bỏ mục đó, viết tiếng Anh', () => {
    const mail = buildWeeklyReportMail({
      ...base,
      locale: 'en',
      report: {
        weekStart: '2026-11-23',
        weekEnd: '2026-11-29',
        totals: totals(3),
        previous: totals(0, 0),
        hardWordCount: 0,
      },
    });
    expect(mail.subject).toBe('📊 You studied 3 words this week');
    expect(mail.html).toContain('Your first week');
    expect(mail.html).not.toContain('Tricky words');
  });
});
