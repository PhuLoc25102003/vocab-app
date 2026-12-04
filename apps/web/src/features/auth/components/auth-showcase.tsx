'use client';

import { CalendarCheck, Check } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const HIGHLIGHTS = ['modes', 'schedule', 'game', 'free'] as const;

/** Cột giới thiệu cạnh form đăng nhập, đăng ký trên màn rộng: cùng ngôn ngữ hình ảnh với landing. */
export function AuthShowcase() {
  const { t } = useTranslation('marketing');
  return (
    <div className="hidden flex-col gap-10 lg:flex">
      <p className="max-w-[14ch] font-card text-display text-balance">
        {t('hero.titleLead')} <span className="landing-mark">{t('hero.titleMark')}</span>
      </p>
      <ul className="grid max-w-md grid-cols-2 gap-x-6 gap-y-2 text-small">
        {HIGHLIGHTS.map((item) => (
          <li key={item} className="flex items-center gap-2">
            <Check aria-hidden className="size-4 shrink-0 text-success-mark" />
            {t(`highlights.${item}`)}
          </li>
        ))}
      </ul>
      <div aria-hidden className="relative w-80">
        <div className="landing-glow absolute -inset-20" />
        <div className="landing-card relative flex aspect-5/4 flex-col items-center justify-center gap-2 rounded-3xl">
          <span className="font-card text-card">remember</span>
          <span className="font-phonetic text-text-muted">/rɪˈmem.bər/</span>
        </div>
        <p className="relative mt-4 flex items-center gap-2 text-small font-medium">
          <CalendarCheck className="size-4 shrink-0 text-primary" />
          {t('demo.goodResult')}
        </p>
      </div>
    </div>
  );
}
