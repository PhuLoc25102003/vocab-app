'use client';

import {
  Award,
  BellRing,
  Check,
  ClipboardCheck,
  CloudRain,
  Flame,
  GraduationCap,
  Headphones,
  Keyboard,
  Layers,
  ListChecks,
  Mic,
  PenLine,
  Shuffle,
  Star,
  TextCursorInput,
  Trophy,
  Users,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import Link from 'next/link';
import type { CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { BRAND_NAME } from '@/components/common/logo';
import { SessionLink } from '@/components/common/session-link';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { FighterJet } from './fighter-jet';
import { HeroCardDemo } from './hero-card-demo';
import { MarketingShell } from './marketing-shell';

/** Thứ tự đúng như lộ trình "Bắt đầu học" trong app. */
const MODES = [
  { key: 'flashcard', icon: Layers },
  { key: 'mcq', icon: ListChecks },
  { key: 'match', icon: Shuffle },
  { key: 'learn', icon: GraduationCap },
  { key: 'write', icon: PenLine },
  { key: 'dictation', icon: Headphones },
  { key: 'cloze', icon: TextCursorInput },
  { key: 'speak', icon: Mic },
  { key: 'test', icon: ClipboardCheck },
  { key: 'word_rain', icon: CloudRain },
] as const satisfies readonly { key: string; icon: LucideIcon }[];

type ModeKey = (typeof MODES)[number]['key'];

const MODE_ICON = Object.fromEntries(MODES.map(({ key, icon }) => [key, icon])) as Record<
  ModeKey,
  LucideIcon
>;

/** Nhóm theo giác quan để người xem thấy mỗi chế độ luyện một kỹ năng khác nhau. */
const MODE_GROUPS = [
  { key: 'see', modes: ['flashcard', 'mcq', 'match'] },
  { key: 'write', modes: ['learn', 'write', 'cloze'] },
  { key: 'listen', modes: ['dictation', 'speak'] },
  { key: 'play', modes: ['test', 'word_rain'] },
] as const satisfies readonly { key: string; modes: readonly ModeKey[] }[];

const GAME_POINTS = [
  { key: 'type', icon: Keyboard },
  { key: 'speak', icon: Mic },
  { key: 'combo', icon: Flame },
] as const satisfies readonly { key: string; icon: LucideIcon }[];

/** Nghĩa rơi trong khung trời: thời gian và độ trễ khác nhau để mưa không đều; `rest` là chỗ đứng khi giảm chuyển động. */
const DROPS = [
  { key: 'first', left: '6%', time: '11s', delay: '-2s', rest: '1.5rem' },
  { key: 'second', left: '60%', time: '13s', delay: '-8s', rest: '3rem' },
  { key: 'third', left: '24%', time: '10s', delay: '-5s', rest: '6.5rem' },
  { key: 'fourth', left: '66%', time: '12s', delay: '-11s', rest: '9rem' },
  { key: 'fifth', left: '10%', time: '14s', delay: '-12.5s', rest: '12rem' },
] as const;

/** Cột rộng dần theo khoảng cách giữa các lần ôn, nhìn là thấy lịch giãn ra. */
const SCHEDULE = ['today', 'day1', 'day6', 'later'] as const;
const HIGHLIGHTS = ['modes', 'schedule', 'game', 'free'] as const;
const LEADERS = [
  { name: 'Minh Anh', xp: '1 240' },
  { name: null, xp: '980' },
  { name: 'Gia Huy', xp: '860' },
] as const;

type FeatureId = 'xp' | 'streak' | 'badges' | 'leaderboard' | 'classes' | 'reminders';

/** Cùng lề với header để mép trái phải của mọi dải thẳng hàng. */
const wrap = 'mx-auto w-full max-w-[1120px] px-4 md:px-6 lg:px-8';
const band = 'py-16 lg:py-24';
const tile = 'relative flex flex-col gap-3 rounded-3xl border border-border bg-surface p-5';

const cssVars = (vars: Record<string, string>) => vars as CSSProperties;

/** Màn Mưa từ thu nhỏ: nghĩa rơi bằng CSS (không canvas), máy bay bắn vào nghĩa đang khoá. */
function RainScene() {
  const { t } = useTranslation('marketing');
  return (
    <figure
      className="relative h-96 overflow-hidden sm:h-[28rem]"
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
        <span className="landing-lock absolute top-[46%] left-1/2 -translate-x-1/2 rounded-full border border-highlight bg-game-panel px-4 py-1.5 font-medium whitespace-nowrap text-highlight">
          {t('sample.meaning')}
        </span>
        <span className="landing-caret absolute top-[calc(46%+2.5rem)] bottom-36 left-1/2 w-0.5 -translate-x-1/2 rounded-full bg-highlight" />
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

function IconChip({ icon: Icon, className }: { icon: LucideIcon; className?: string }) {
  return (
    <span
      className={cn(
        'flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary',
        className,
      )}
    >
      <Icon aria-hidden className="size-5" />
    </span>
  );
}

function SectionHeading({
  id,
  title,
  description,
  className,
}: {
  id: string;
  title: string;
  description: string;
  className?: string;
}) {
  return (
    <div className={cn('flex max-w-[65ch] flex-col gap-3', className)}>
      <h2 id={id} className="font-card text-card text-balance">
        {title}
      </h2>
      <p className="text-text-muted">{description}</p>
    </div>
  );
}

function FeatureText({ id }: { id: FeatureId }) {
  const { t } = useTranslation('marketing');
  return (
    <>
      <h3 className="text-h3">{t(`features.${id}.title`)}</h3>
      <p className="text-small text-text-muted">{t(`features.${id}.description`)}</p>
    </>
  );
}

function StartLink() {
  const { t } = useTranslation('marketing');
  return (
    <SessionLink
      guest={{ href: '/register', label: t('start.guest') }}
      member={{ href: '/dashboard', label: t('start.member') }}
    />
  );
}

function Hero() {
  const { t } = useTranslation('marketing');
  return (
    <section aria-labelledby="hero-heading" className="landing-grid overflow-hidden">
      <div
        className={cn(
          wrap,
          'grid items-center gap-12 py-12 sm:py-16 lg:min-h-[calc(100svh-4rem)] lg:grid-cols-[1.15fr_1fr] lg:gap-16 lg:py-20',
        )}
      >
        <div className="landing-enter flex flex-col gap-6">
          <h1 id="hero-heading" className="font-card text-display tracking-tight text-balance">
            {t('hero.title')}
          </h1>
          <p className="max-w-[52ch] text-text-muted">
            {t('hero.description', { brand: BRAND_NAME })}
          </p>
          <div className="flex flex-wrap gap-3">
            <StartLink />
            <Button asChild variant="secondary">
              <Link href="/explore">{t('hero.explore')}</Link>
            </Button>
          </div>
          <ul className="grid grid-cols-2 gap-x-6 gap-y-2 text-small sm:flex sm:flex-wrap">
            {HIGHLIGHTS.map((item) => (
              <li key={item} className="flex items-center gap-2">
                <Check aria-hidden className="size-4 shrink-0 text-success-mark" />
                {t(`highlights.${item}`)}
              </li>
            ))}
          </ul>
        </div>
        <div className="landing-enter pb-4 [animation-delay:120ms]">
          <HeroCardDemo />
        </div>
      </div>
    </section>
  );
}

function ScheduleSection() {
  const { t } = useTranslation('marketing');
  return (
    <section aria-labelledby="schedule-heading" className={cn(wrap, band, 'flex flex-col gap-12')}>
      <SectionHeading
        id="schedule-heading"
        title={t('scheduleSection.title')}
        description={t('scheduleSection.description')}
      />
      <ol className="grid gap-8 sm:grid-cols-2 lg:grid-cols-[1fr_1.5fr_2.25fr_3fr] lg:gap-0">
        {SCHEDULE.map((step, index) => (
          <li
            key={step}
            className="relative flex flex-col gap-1 border-l-2 border-primary pl-5 lg:border-t-2 lg:border-l-0 lg:pt-6 lg:pr-6 lg:pl-0"
          >
            <span
              aria-hidden
              className={cn(
                'absolute top-1 -left-[7px] size-3 rounded-full border-2 border-primary lg:-top-[7px] lg:left-0',
                index === SCHEDULE.length - 1 ? 'bg-primary' : 'bg-bg',
              )}
            />
            <span className="font-card text-h2">{t(`schedule.${step}.when`)}</span>
            <span className="text-text-muted">{t(`schedule.${step}.what`)}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

function ModesSection() {
  const { t } = useTranslation('marketing');
  return (
    <section
      aria-labelledby="modes-heading"
      className={cn(wrap, band, 'grid gap-10 lg:grid-cols-[minmax(0,22rem)_1fr] lg:gap-16')}
    >
      <SectionHeading
        id="modes-heading"
        title={t('modesSection.title')}
        description={t('modesSection.description')}
        className="lg:sticky lg:top-24 lg:self-start"
      />
      <div className="flex flex-col">
        {MODE_GROUPS.map((group) => (
          <div
            key={group.key}
            className="grid gap-4 border-t border-border-strong py-6 md:grid-cols-[10rem_1fr]"
          >
            <h3 className="text-h3">{t(`modeGroups.${group.key}`)}</h3>
            <ul className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
              {group.modes.map((mode) => (
                <li key={mode} className="flex items-start gap-3">
                  <IconChip icon={MODE_ICON[mode]} />
                  <span className="flex min-w-0 flex-col">
                    <span className="font-semibold">{t(`modes.${mode}.name`)}</span>
                    <span className="text-small text-text-muted">
                      {t(`modes.${mode}.description`)}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

function PathSection() {
  const { t } = useTranslation('marketing');
  return (
    <section aria-labelledby="path-heading" className="border-y border-border bg-surface">
      <div className={cn(wrap, band, 'grid gap-10 lg:grid-cols-[minmax(0,22rem)_1fr] lg:gap-16')}>
        <SectionHeading
          id="path-heading"
          title={t('pathSection.title')}
          description={t('pathSection.description')}
        />
        <ol className="grid grid-cols-2 gap-3 self-center sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
          {MODES.map(({ key }, index) => {
            const last = index === MODES.length - 1;
            return (
              <li
                key={key}
                className={cn(
                  'flex min-h-12 items-center gap-3 rounded-2xl border px-3 py-2 text-small font-medium',
                  last
                    ? 'border-primary bg-primary text-primary-fg sm:col-span-2 lg:col-span-1 xl:col-span-2'
                    : 'border-border bg-bg',
                )}
              >
                <span
                  className={cn(
                    'flex size-7 shrink-0 items-center justify-center rounded-full font-semibold tabular-nums',
                    last ? 'bg-primary-fg text-primary' : 'bg-primary-soft text-primary',
                  )}
                >
                  {index + 1}
                </span>
                {t(`modes.${key}.name`)}
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

function GameSection() {
  const { t } = useTranslation('marketing');
  return (
    <section aria-labelledby="game-heading" className="landing-sky text-game-ink">
      <div
        className={cn(wrap, band, 'grid items-center gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-16')}
      >
        <div className="flex flex-col gap-6">
          <h2 id="game-heading" className="font-card text-card text-balance">
            {t('gameSection.title')}
          </h2>
          <p className="max-w-[52ch] text-game-ink-muted">{t('gameSection.description')}</p>
          <ul className="flex flex-col gap-4">
            {GAME_POINTS.map(({ key, icon: Icon }) => (
              <li key={key} className="flex items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-game-glow/30 bg-game-panel">
                  <Icon aria-hidden className="size-5 text-game-glow" />
                </span>
                {t(`gameSection.points.${key}`)}
              </li>
            ))}
          </ul>
        </div>
        <div className="overflow-hidden rounded-sheet border border-game-glow/25 shadow-raised">
          <RainScene />
        </div>
      </div>
    </section>
  );
}

function FeaturesSection() {
  const { t } = useTranslation('marketing');
  return (
    <section aria-labelledby="features-heading" className={cn(wrap, band, 'flex flex-col gap-10')}>
      <SectionHeading
        id="features-heading"
        title={t('featuresSection.title')}
        description={t('featuresSection.description')}
      />
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <li className={cn(tile, 'sm:col-span-2')}>
          <span className="landing-float absolute top-5 right-5 rounded-full bg-highlight px-2.5 py-0.5 text-tiny font-semibold text-highlight-fg">
            {t('features.xp.gain')}
          </span>
          <IconChip icon={Zap} />
          <FeatureText id="xp" />
          <div className="mt-auto flex items-center gap-3">
            <span className="text-small font-semibold whitespace-nowrap text-primary">
              {t('features.xp.level')}
            </span>
            <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-primary-soft">
              <span className="landing-grow block h-full w-full rounded-full bg-primary" />
            </span>
          </div>
        </li>
        <li className={tile}>
          <Flame aria-hidden className="landing-flame size-10 fill-highlight/30 text-highlight" />
          <FeatureText id="streak" />
          <div className="mt-auto flex items-center gap-1.5" aria-hidden>
            {Array.from({ length: 7 }, (_, day) => (
              <span
                key={day}
                className={cn('size-3 rounded-full', day < 5 ? 'bg-highlight' : 'bg-border')}
              />
            ))}
          </div>
          <span className="text-small font-medium">{t('features.streak.days')}</span>
        </li>
        <li className={cn(tile, 'lg:row-span-2')}>
          <IconChip icon={Trophy} />
          <FeatureText id="leaderboard" />
          <ol className="mt-auto flex flex-col gap-2" aria-hidden>
            {LEADERS.map(({ name, xp }, index) => (
              <li
                key={xp}
                className={cn(
                  'flex items-center gap-3 rounded-xl px-3 py-2 text-small',
                  name === null ? 'bg-primary-soft font-semibold text-primary' : 'bg-bg',
                )}
              >
                <span className="tabular-nums">{index + 1}</span>
                <span className="min-w-0 flex-1 truncate">
                  {name ?? t('features.leaderboard.you')}
                </span>
                <span className="tabular-nums">{xp} XP</span>
              </li>
            ))}
          </ol>
        </li>
        <li className={tile}>
          <span className="flex -space-x-2" aria-hidden>
            {[Award, Star, Flame].map((Icon, index) => (
              <span
                key={index}
                className="flex size-10 items-center justify-center rounded-full border-2 border-bg bg-primary-soft text-primary"
              >
                <Icon className="size-5" />
              </span>
            ))}
          </span>
          <FeatureText id="badges" />
        </li>
        <li className={tile}>
          <IconChip icon={Users} />
          <FeatureText id="classes" />
        </li>
        <li className={tile}>
          <IconChip icon={BellRing} />
          <FeatureText id="reminders" />
        </li>
      </ul>
    </section>
  );
}

function StartSection() {
  const { t } = useTranslation('marketing');
  return (
    <section aria-labelledby="start-heading" className="bg-board text-board-fg">
      <div className={cn(wrap, band, 'flex flex-col items-start gap-6')}>
        <h2 id="start-heading" className="max-w-[16ch] font-card text-display text-balance">
          {t('cta.title')}
        </h2>
        <p className="max-w-[52ch] text-board-muted">{t('cta.description')}</p>
        <StartLink />
      </div>
    </section>
  );
}

export function LandingPage() {
  return (
    <MarketingShell>
      <main className="flex flex-1 flex-col">
        <Hero />
        <ScheduleSection />
        <ModesSection />
        <PathSection />
        <GameSection />
        <FeaturesSection />
        <StartSection />
      </main>
    </MarketingShell>
  );
}
