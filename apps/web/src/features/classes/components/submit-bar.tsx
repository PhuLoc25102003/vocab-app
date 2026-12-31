'use client';

import { useTranslation } from 'react-i18next';

/** Bao nhiêu em đã nộp trên số em phải làm, nhìn thanh là biết bài nào cần nhắc. */
export function SubmitBar({ submitted, memberCount }: { submitted: number; memberCount: number }) {
  const { t } = useTranslation('classes');
  const value = memberCount ? Math.round((submitted * 100) / memberCount) : 0;
  return (
    <span className="flex items-center gap-2">
      <span
        role="meter"
        aria-label={t('overview.submitted')}
        aria-valuemin={0}
        aria-valuemax={memberCount}
        aria-valuenow={submitted}
        className="h-1.5 w-16 overflow-hidden rounded-full bg-border sm:w-20"
      >
        <span className="block h-full bg-primary" style={{ width: `${value}%` }} />
      </span>
      <span className="text-small tabular-nums">
        {submitted}/{memberCount}
      </span>
    </span>
  );
}
