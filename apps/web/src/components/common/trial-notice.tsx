'use client';

import { Sparkles } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';

/** Dòng báo đang thử nghiệm miễn phí, báo trước sẽ có gói để người dùng sớm không bất ngờ. */
export function TrialNotice({ className }: { className?: string }) {
  const { t } = useTranslation('common');
  return (
    <p
      className={cn(
        'flex items-start gap-2 rounded-lg bg-primary-soft px-3 py-2 text-small text-text',
        className,
      )}
    >
      <Sparkles aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
      <span>{t('trialNotice')}</span>
    </p>
  );
}
