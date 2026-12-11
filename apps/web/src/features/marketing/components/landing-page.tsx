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
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { BRAND_NAME } from '@/components/common/logo';
import { SessionLink } from '@/components/common/session-link';
import { TrialNotice } from '@/components/common/trial-notice';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useScrollMotion } from '../hooks/use-scroll-motion';
import { HeroCardDemo } from './hero-card-demo';
import { MarketingShell } from './marketing-shell';
import { RainScene, wrap } from './rain-scene';

const Journey = dynamic(() => import('./journey').then((mod) => mod.Journey), { ssr: false });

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

/** Cột rộng dần theo khoảng cách giữa các lần ôn, nhìn là thấy lịch giãn ra. */
const SCHEDULE = ['today', 'day1', 'day6', 'later'] as const;
const HIGHLIGHTS = ['modes', 'schedule', 'game', 'free'] as const;
const LEADERS = [
  { name: 'Minh Anh', xp: '1 240' },
  { name: null, xp: '980' },
  { name: 'Gia Huy', xp: '860' },
] as const;

type FeatureId = 'xp' | 'streak' | 'badges' | 'leaderboard' | 'classes' | 'reminders';

const band = 'py-16 lg:py-24';
const tile = 'relative flex flex-col gap-3 rounded-3xl border border-border bg-surface p-5';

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

const ORBIT = [
  { key: 'first', className: 'top-[6%] -left-[30%]' },
  { key: 'second', className: 'top-[2%] -right-[28%] [animation-delay:-2s]' },
  { key: 'fourth', className: 'top-[48%] -left-[36%] [animation-delay:-4s]' },
  { key: 'fifth', className: 'top-[42%] -right-[34%] [animation-delay:-1s]' },
] as const;

function Hero() {
  const { t } = useTranslation('marketing');
  return (
    <section aria-labelledby="hero-heading" className="landing-grid overflow-hidden">
      <div
        className={cn(
          wrap,
          'flex flex-col items-center gap-16 pt-14 pb-20 text-center sm:pt-20 lg:gap-20 lg:pt-24 lg:pb-28',
        )}
      >
        <div className="landing-enter flex flex-col items-center gap-7">
          <h1
            id="hero-heading"
            className="max-w-[15ch] font-card text-hero tracking-tight text-balance"
          >
            {t('hero.titleLead')} <span className="landing-mark">{t('hero.titleMark')}</span>
          </h1>
          <p className="max-w-[56ch] text-text-muted">
            {t('hero.description', { brand: BRAND_NAME })}
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <StartLink />
            <Button asChild variant="secondary">
              <Link href="/explore">{t('hero.explore')}</Link>
            </Button>
            <Button asChild variant="ghost">
              <Link href="/classes?teacher=1">{t('hero.teachers')}</Link>
            </Button>
          </div>
          <TrialNotice className="max-w-xl text-left" />
          <ul className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-small">
            {HIGHLIGHTS.map((item) => (
              <li key={item} className="flex items-center gap-2">
                <Check aria-hidden className="size-4 shrink-0 text-success-mark" />
                {t(`highlights.${item}`)}
              </li>
            ))}
          </ul>
        </div>
        <div className="landing-enter relative w-full max-w-md text-left [animation-delay:150ms]">
          <div aria-hidden className="landing-glow absolute -inset-32" />
          {ORBIT.map(({ key, className }) => (
            <span
              key={key}
              aria-hidden
              className={cn(
                'landing-float absolute hidden rounded-full border border-game-glow/30 bg-game-panel px-3 py-1 text-small whitespace-nowrap text-game-ink lg:block',
                className,
              )}
            >
              {t(`gameSection.drops.${key}`)}
            </span>
          ))}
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
      <div className={cn(wrap, band, 'flex flex-col gap-10')}>
        <SectionHeading
          id="path-heading"
          title={t('pathSection.title')}
          description={t('pathSection.description')}
        />
        <ol className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          {MODES.map(({ key }, index) => {
            const last = index === MODES.length - 1;
            return (
              <li
                key={key}
                className={cn(
                  'flex min-h-12 items-center gap-3 rounded-2xl border px-3 py-2 text-small font-medium',
                  last ? 'border-primary bg-primary text-primary-fg' : 'border-border bg-bg',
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

function StartSection({ motion }: { motion: boolean }) {
  const { t } = useTranslation('marketing');
  const stamp = useRef<HTMLSpanElement>(null);

  // Thẻ quay về cuối hành trình và được đóng dấu khi cuộn tới.
  useEffect(() => {
    const element = stamp.current;
    if (!motion || !element) return;
    let cancelled = false;
    let cleanup: (() => void) | undefined;

    void Promise.all([import('gsap'), import('gsap/ScrollTrigger')]).then(
      ([{ default: gsap }, { ScrollTrigger }]) => {
        if (cancelled) return;
        gsap.registerPlugin(ScrollTrigger);
        const tween = gsap.from(element, {
          scale: 2.4,
          autoAlpha: 0,
          duration: 0.35,
          ease: 'back.out(2)',
          scrollTrigger: {
            trigger: element,
            start: 'top 80%',
            toggleActions: 'play none none reverse',
          },
        });
        cleanup = () => {
          tween.scrollTrigger?.kill();
          tween.kill();
        };
      },
    );

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [motion]);

  return (
    <section aria-labelledby="start-heading" className={cn(wrap, 'pb-16 lg:pb-24')}>
      <div className="grid items-center gap-12 overflow-hidden rounded-sheet bg-highlight p-8 text-highlight-fg sm:p-12 lg:grid-cols-[1.3fr_1fr] lg:p-16">
        <div className="flex flex-col items-start gap-6">
          <h2 id="start-heading" className="max-w-[16ch] font-card text-display text-balance">
            {t('cta.title')}
          </h2>
          <p className="max-w-[52ch] text-highlight-fg/75">{t('cta.description')}</p>
          <StartLink />
        </div>
        <div
          aria-hidden
          className="landing-card relative mx-auto flex aspect-5/4 w-full max-w-xs flex-col items-center justify-center gap-2 rounded-3xl text-text"
        >
          <span className="font-card text-card">remember</span>
          <span className="font-phonetic text-text-muted">/rɪˈmem.bər/</span>
          <span
            ref={stamp}
            className="absolute right-4 bottom-4 -rotate-12 rounded-xl border-4 border-success-mark px-3 py-1 font-card text-h2 text-success"
          >
            {t('journey.mastered')}
          </span>
        </div>
      </div>
    </section>
  );
}

/** Cuộn mượt cho trang giới thiệu trên thiết bị có chuột, đồng bộ với ScrollTrigger; tắt khi giảm chuyển động hoặc cảm ứng. */
function useSmoothScroll(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    if (typeof window.matchMedia === 'function' && !window.matchMedia('(pointer: fine)').matches) {
      return;
    }
    let cancelled = false;
    let cleanup: (() => void) | undefined;

    void Promise.all([import('gsap'), import('gsap/ScrollTrigger'), import('lenis')]).then(
      ([{ default: gsap }, { ScrollTrigger }, { default: Lenis }]) => {
        if (cancelled) return;
        gsap.registerPlugin(ScrollTrigger);
        const lenis = new Lenis({ autoRaf: false });
        lenis.on('scroll', ScrollTrigger.update);
        const tick = (time: number) => lenis.raf(time * 1000);
        gsap.ticker.add(tick);
        gsap.ticker.lagSmoothing(0);
        cleanup = () => {
          gsap.ticker.remove(tick);
          lenis.destroy();
        };
      },
    );

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [enabled]);
}

export function LandingPage() {
  const motion = useScrollMotion();
  useSmoothScroll(motion);
  return (
    <MarketingShell>
      <main className="flex flex-1 flex-col">
        <Hero />
        {motion ? (
          <>
            <Journey />
            <div aria-hidden className="landing-dusk h-48" />
            <PathSection />
          </>
        ) : (
          <>
            <ScheduleSection />
            <ModesSection />
            <PathSection />
            <GameSection />
          </>
        )}
        <FeaturesSection />
        <StartSection motion={motion} />
      </main>
    </MarketingShell>
  );
}
