'use client';

import { Check, Clock, X, type LucideIcon } from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { SessionLink } from '@/components/common/session-link';
import { TrialNotice } from '@/components/common/trial-notice';
import { Button } from '@/components/ui/button';
import { TEACHER_PATH } from '@/lib/teacher-path';
import { cn } from '@/lib/utils';
import { MarketingShell } from './marketing-shell';
import { wrap } from './rain-scene';

const STEPS = ['create', 'invite', 'assign'] as const;

const SAMPLE = [
  { name: 'Minh Anh', status: 'done', icon: Check, tone: 'bg-success-soft text-success' },
  { name: 'Gia Huy', status: 'doing', icon: Clock, tone: 'bg-warning-soft text-warning' },
  { name: 'Bảo Ngọc', status: 'missed', icon: X, tone: 'bg-danger-soft text-danger' },
] as const satisfies readonly { name: string; status: string; icon: LucideIcon; tone: string }[];

function StartLink() {
  const { t } = useTranslation('marketing');
  return (
    <SessionLink
      guest={{
        href: `/register?next=${encodeURIComponent(TEACHER_PATH)}` as Route,
        label: t('teachers.start'),
      }}
      member={{ href: TEACHER_PATH as Route, label: t('teachers.start') }}
    />
  );
}

/** Bảng mẫu để thầy cô thấy ngay mình sẽ nhận được gì. */
function SampleProgress() {
  const { t } = useTranslation('marketing');
  return (
    <figure className="flex w-full flex-col gap-3 rounded-3xl border border-border bg-surface p-5">
      <figcaption className="flex flex-col">
        <span className="font-semibold">{t('teachers.sample.title')}</span>
        <span className="text-small text-text-muted">{t('teachers.sample.note')}</span>
      </figcaption>
      <ul className="flex flex-col divide-y divide-border">
        {SAMPLE.map(({ name, status, icon: Icon, tone }) => (
          <li key={name} className="flex min-h-14 items-center justify-between gap-3">
            <span className="min-w-0 truncate">{name}</span>
            <span
              className={cn(
                'inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-small font-medium',
                tone,
              )}
            >
              <Icon aria-hidden className="size-4" />
              {t(`teachers.sample.${status}`)}
            </span>
          </li>
        ))}
      </ul>
    </figure>
  );
}

/**
 * Trang để chia sẻ trong nhóm giáo viên. Mọi nút đều dẫn tới hộp xác nhận bật tài khoản giáo viên,
 * nên học sinh vào web bằng đường khác không bao giờ gặp hộp này.
 */
export function TeachersPage() {
  const { t } = useTranslation('marketing');
  return (
    <MarketingShell>
      <main className="flex flex-1 flex-col">
        <section
          aria-labelledby="teachers-heading"
          className={cn(
            wrap,
            'grid items-center gap-10 py-10 sm:py-16 lg:grid-cols-[1.2fr_1fr] lg:gap-16 lg:py-24',
          )}
        >
          <div className="flex flex-col items-start gap-5">
            <h1 id="teachers-heading" className="max-w-[18ch] font-card text-display text-balance">
              {t('teachers.title')}
            </h1>
            <p className="max-w-[56ch] text-text-muted">{t('teachers.description')}</p>
            <div className="flex flex-wrap gap-3">
              <StartLink />
              <Button asChild variant="secondary">
                <Link href="/public/explore">{t('teachers.try')}</Link>
              </Button>
            </div>
            <TrialNotice className="max-w-xl" />
          </div>
          <SampleProgress />
        </section>

        <section aria-labelledby="teacher-steps" className="border-y border-border bg-surface">
          <div className={cn(wrap, 'flex flex-col gap-8 py-12 lg:py-16')}>
            <h2 id="teacher-steps" className="font-card text-card text-balance">
              {t('teachers.stepsTitle')}
            </h2>
            <ol className="grid gap-6 md:grid-cols-3">
              {STEPS.map((step, index) => (
                <li key={step} className="flex items-start gap-3">
                  <span
                    aria-hidden
                    className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-soft font-semibold text-primary tabular-nums"
                  >
                    {index + 1}
                  </span>
                  <div className="flex flex-col gap-1">
                    <h3 className="text-h3">{t(`teachers.steps.${step}.title`)}</h3>
                    <p className="text-text-muted">{t(`teachers.steps.${step}.description`)}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className={cn(wrap, 'flex flex-wrap items-center gap-x-3 py-8')}>
          <p className="text-text-muted">{t('teachers.student')}</p>
          <Link
            href={'/classes?join=1' as Route}
            className="inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-4"
          >
            {t('teachers.studentJoin')}
          </Link>
        </section>
      </main>
    </MarketingShell>
  );
}
