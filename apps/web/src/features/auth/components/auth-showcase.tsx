'use client';

import { CalendarCheck, Check } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const HIGHLIGHTS = ['modes', 'schedule', 'game', 'free'] as const;

/** Cột giới thiệu cạnh form đăng nhập, đăng ký trên màn rộng: cùng ngôn ngữ hình ảnh với landing. */
export function AuthShowcase() {
  const { t } = useTranslation('marketing');
  return (
    <div className="hidden w-full max-w-lg flex-col gap-8 lg:flex">
      <p className="font-card text-card text-balance">
        {t('hero.titleLead')} <span className="landing-mark">{t('hero.titleMark')}</span>
      </p>
      <ul className="grid grid-cols-2 gap-x-6 gap-y-2 text-small">
        {HIGHLIGHTS.map((item) => (
          <li key={item} className="flex items-center gap-2">
            <Check aria-hidden className="size-4 shrink-0 text-success-mark" />
            {t(`highlights.${item}`)}
          </li>
        ))}
      </ul>
      <div aria-hidden className="relative">
        <div className="landing-glow absolute -inset-16" />
        <div className="landing-card relative flex aspect-2/1 flex-col items-center justify-center gap-2 rounded-3xl pb-10">
          <span className="font-card text-h1 font-medium">remember</span>
          <span className="font-phonetic text-text-muted">/rɪˈmem.bər/</span>
          <span className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full bg-primary-soft px-3 py-1 text-small font-medium whitespace-nowrap text-primary">
            <CalendarCheck className="size-4 shrink-0" />
            {t('demo.goodResult')}
          </span>
        </div>
      </div>
    </div>
  );
}
