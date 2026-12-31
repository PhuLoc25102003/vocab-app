'use client';

import type { CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import { FighterJet } from './fighter-jet';

/** Cùng lề với header để mép trái phải của mọi dải thẳng hàng. */
export const wrap = 'mx-auto w-full max-w-[1120px] px-4 md:px-6 lg:px-8';

/** Nghĩa rơi trong khung trời: thời gian và độ trễ khác nhau để mưa không đều; `rest` là chỗ đứng khi giảm chuyển động. */
const DROPS = [
  { key: 'first', left: '6%', time: '11s', delay: '-2s', rest: '1.5rem' },
  { key: 'second', left: '60%', time: '13s', delay: '-8s', rest: '3rem' },
  { key: 'third', left: '24%', time: '10s', delay: '-5s', rest: '6.5rem' },
  { key: 'fourth', left: '66%', time: '12s', delay: '-11s', rest: '9rem' },
  { key: 'fifth', left: '10%', time: '14s', delay: '-12.5s', rest: '12rem' },
] as const;

const cssVars = (vars: Record<string, string>) => vars as CSSProperties;

/** Màn Mưa từ thu nhỏ: nghĩa rơi bằng CSS (không canvas), máy bay bắn vào nghĩa đang khoá. */
export function RainScene({ className }: { className?: string }) {
  const { t } = useTranslation('marketing');
  return (
    <figure
      className={cn('relative h-96 overflow-hidden sm:h-[28rem]', className)}
      // Đo theo chiều cao khung để nghĩa rơi tới ngay trên thanh gõ dù khung cao bao nhiêu.
      style={cssVars({ containerType: 'size', '--rain-depth': 'calc(100cqh - 6rem)' })}
    >
      <div aria-hidden className="absolute inset-0">
        {DROPS.map(({ key, left, time, delay, rest }) => (
          <span
            key={key}
            className="landing-drop absolute top-0 rounded-full border border-game-glow/40 bg-game-panel px-3 py-1 text-small whitespace-nowrap text-game-ink"
            style={cssVars({
              left,
              '--rain-time': time,
              '--rain-delay': delay,
              '--rain-rest': rest,
            })}
          >
            {t(`gameSection.drops.${key}`)}
          </span>
        ))}
        <span className="landing-lock absolute top-[min(46%,calc(100%-11rem))] left-1/2 -translate-x-1/2 rounded-full border border-highlight bg-game-panel px-4 py-1.5 font-medium whitespace-nowrap text-highlight">
          {t('sample.meaning')}
        </span>
        <span className="landing-caret absolute top-[calc(min(46%,100%-11rem)+2.5rem)] bottom-36 left-1/2 w-0.5 -translate-x-1/2 rounded-full bg-highlight" />
        <FighterJet className="absolute bottom-14 left-1/2 w-16 -translate-x-1/2 drop-shadow-[0_0_10px_var(--game-glow)]" />
        <div className="absolute inset-x-4 bottom-3 flex items-center gap-1 rounded-md border border-highlight/60 bg-game-panel px-4 py-2 font-card text-h3 tracking-wide text-highlight">
          rem
          <span className="landing-caret inline-block h-6 w-0.5 bg-highlight" />
        </div>
      </div>
      <figcaption className="sr-only">{t('gameSection.preview')}</figcaption>
    </figure>
  );
}
