'use client';

import { MessageCircle } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { supportZaloUrl } from '@/lib/support';

const DISMISS_KEY = 'vocab.teacherFeedbackAsked';
/** Đủ học sinh để giáo viên đã dùng thật, hỏi sớm hơn thì chưa có gì để kể. */
const MIN_STUDENTS = 3;

function wasAsked(): boolean {
  try {
    return localStorage.getItem(DISMISS_KEY) === '1';
  } catch {
    return false;
  }
}

/** Hỏi thăm giáo viên một lần trên mỗi thiết bị; nhắn Zalo hay "Để sau" đều không hiện lại. */
export function TeacherFeedbackCard({ studentCount }: { studentCount: number }) {
  const { t } = useTranslation('classes');
  const [asked, setAsked] = useState(wasAsked);
  const url = supportZaloUrl();

  if (asked || !url || studentCount < MIN_STUDENTS) return null;

  const dismiss = () => {
    try {
      localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // Không lưu được thì chỉ ẩn trong lần mở trang này.
    }
    setAsked(true);
  };

  return (
    <section
      aria-labelledby="teacher-feedback-title"
      className="glass-surface flex flex-col gap-4 rounded-xl border border-border p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
    >
      <div className="flex min-w-0 flex-col gap-1">
        <h2 id="teacher-feedback-title" className="text-h3">
          {t('feedback.title')}
        </h2>
        <p className="text-small text-text-muted">{t('feedback.body')}</p>
      </div>
      <div className="flex shrink-0 flex-wrap gap-2">
        <Button asChild variant="secondary">
          <a href={url} target="_blank" rel="noopener noreferrer" onClick={dismiss}>
            <MessageCircle aria-hidden className="size-4" />
            {t('feedback.zalo')}
          </a>
        </Button>
        <Button variant="ghost" onClick={dismiss}>
          {t('feedback.later')}
        </Button>
      </div>
    </section>
  );
}
