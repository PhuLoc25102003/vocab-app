'use client';

import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { MarketingShell } from './marketing-shell';

export interface LegalSection {
  title: string;
  body: ReactNode[];
}

interface LegalPageProps {
  title: string;
  updatedAt: string;
  intro: string;
  sections: LegalSection[];
}

const wrap = 'mx-auto w-full max-w-[1120px] px-4 md:px-6 lg:px-8';

/** Trang văn bản dài như chính sách bảo mật, điều khoản sử dụng: tiêu đề lớn, mục lục dính bên trái. */
export function LegalPage({ title, updatedAt, intro, sections }: LegalPageProps) {
  const { t } = useTranslation('marketing');
  return (
    <MarketingShell night>
      <main className="flex flex-1 flex-col">
        <header className="landing-grid border-b border-border">
          <div className={`${wrap} flex flex-col gap-5 py-14 lg:py-20`}>
            <p className="text-small text-text-muted">
              {t('legal.updatedAt', { date: updatedAt })}
            </p>
            <h1 className="max-w-[18ch] font-card text-display text-balance">{title}</h1>
            <p className="max-w-[60ch] text-h3 font-normal text-text-muted">{intro}</p>
          </div>
        </header>

        <div
          className={`${wrap} grid gap-12 py-12 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-16 lg:py-16`}
        >
          <nav aria-label={t('legal.toc')} className="hidden lg:block">
            <ol className="sticky top-24 flex flex-col gap-1 border-l border-border">
              {sections.map(({ title: heading }, index) => (
                <li key={heading}>
                  <a
                    href={`#section-${index + 1}`}
                    className="-ml-px flex min-h-11 items-center gap-3 border-l-2 border-transparent py-1 pl-4 text-small text-text-muted transition-colors duration-fast hover:border-primary hover:text-text"
                  >
                    <span className="font-semibold text-primary tabular-nums">{index + 1}</span>
                    {heading}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <article className="flex max-w-[65ch] flex-col">
            {sections.map(({ title: heading, body }, index) => (
              <section
                key={heading}
                id={`section-${index + 1}`}
                aria-labelledby={`section-${index + 1}-title`}
                className="flex scroll-mt-24 flex-col gap-3 border-t border-border py-8 first:border-t-0 first:pt-0"
              >
                <h2
                  id={`section-${index + 1}-title`}
                  className="flex items-baseline gap-3 font-card text-h2"
                >
                  <span className="text-primary tabular-nums">{index + 1}.</span> {heading}
                </h2>
                {body.map((paragraph, paragraphIndex) => (
                  <p key={paragraphIndex} className="leading-7 text-text-muted">
                    {paragraph}
                  </p>
                ))}
              </section>
            ))}
          </article>
        </div>
      </main>
    </MarketingShell>
  );
}
