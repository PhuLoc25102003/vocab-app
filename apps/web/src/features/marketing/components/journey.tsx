'use client';

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { CheckCircle2, Flame, Keyboard, Mic, Volume2 } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import { RainScene, wrap } from './rain-scene';

const SCHEDULE = ['today', 'day1', 'day6', 'later'] as const;
/** Khoảng cách giữa các lần ôn giãn ra theo tỉ lệ này khi cuộn qua chương lịch ôn. */
const GAP_GROWTH = [1, 2.5, 4];
const FACES = ['flashcard', 'mcq', 'write', 'dictation', 'speak'] as const;
const OPTIONS = ['o1', 'o2', 'o3', 'o4'] as const;
const WAVE = [40, 70, 55, 90, 65, 100, 45, 80, 60, 35, 75, 50];
const GAME_POINTS = [
  { key: 'type', icon: Keyboard },
  { key: 'speak', icon: Mic },
  { key: 'combo', icon: Flame },
] as const;

const face =
  'absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-3xl p-5 landing-card';
const chapter = 'absolute inset-0 flex flex-col justify-center gap-4';

function FaceTag({ mode }: { mode: (typeof FACES)[number] }) {
  const { t } = useTranslation('marketing');
  return (
    <span className="absolute top-3 left-4 text-tiny text-text-muted">
      {t(`modes.${mode}.name`)}
    </span>
  );
}

/** Thẻ "remember" đổi dạng qua từng chế độ học; chỉ để minh hoạ nên ẩn với trình đọc màn hình. */
function MorphCard() {
  const { t } = useTranslation('marketing');
  const meaning = t('demo.words.remember.meaning');
  return (
    <div
      data-card
      aria-hidden
      className="absolute top-[40%] left-1/2 aspect-5/4 w-[min(22rem,80%)] -translate-x-1/2 lg:w-[min(30rem,85%)] -translate-y-1/2 transform-3d"
    >
      <div data-face className={face}>
        <FaceTag mode="flashcard" />
        <span className="font-card text-card">remember</span>
        <span className="font-phonetic text-text-muted">/rɪˈmem.bər/</span>
      </div>
      <div data-face className={face}>
        <FaceTag mode="mcq" />
        <span className="font-card text-h2">remember</span>
        <span className="grid w-full grid-cols-2 gap-2 text-small">
          {OPTIONS.map((option, index) => (
            <span
              key={option}
              className={cn(
                'truncate rounded-xl border px-2 py-1.5 text-center',
                index === 0
                  ? 'border-success-mark bg-success-soft font-semibold text-success'
                  : 'border-border',
              )}
            >
              {t(`journey.options.${option}`)}
            </span>
          ))}
        </span>
      </div>
      <div data-face className={face}>
        <FaceTag mode="write" />
        <span className="text-h3">{meaning}</span>
        <span className="flex w-full items-center gap-1 rounded-xl border-2 border-primary px-3 py-2 font-card text-h2">
          remem
          <span className="landing-caret inline-block h-6 w-0.5 bg-primary" />
        </span>
      </div>
      <div data-face className={face}>
        <FaceTag mode="dictation" />
        <span className="flex size-12 items-center justify-center rounded-full bg-primary text-primary-fg">
          <Volume2 className="size-6" />
        </span>
        <span className="flex h-10 items-center gap-1">
          {WAVE.map((height, index) => (
            <span
              key={index}
              className="w-1.5 rounded-full bg-primary"
              style={{ height: `${height}%` }}
            />
          ))}
        </span>
        <span className="font-card text-h3 tracking-[0.3em] text-text-muted">________</span>
      </div>
      <div data-face className={face}>
        <FaceTag mode="speak" />
        <span className="mic-listening flex size-12 items-center justify-center rounded-full bg-highlight text-highlight-fg">
          <Mic className="size-6" />
        </span>
        <span className="font-card text-h2">remember</span>
        <span className="flex items-center gap-1.5 text-small font-semibold text-success">
          <CheckCircle2 className="size-4" />
          {t('journey.correct')}
        </span>
      </div>
    </div>
  );
}

function ScheduleTrack() {
  const { t } = useTranslation('marketing');
  return (
    <div data-track aria-hidden className="absolute inset-x-2 bottom-[8%] flex items-center">
      {SCHEDULE.map((step, index) => (
        <div key={step} className="contents">
          {index > 0 && <span data-gap className="h-0.5 flex-1 bg-primary/40" />}
          <span className="relative flex size-4 shrink-0 items-center justify-center rounded-full border-2 border-primary bg-bg">
            <span data-fill className="size-2 rounded-full bg-primary" />
            <span
              className={cn(
                'absolute text-small font-medium whitespace-nowrap',
                index % 2 === 0 ? 'top-6' : 'bottom-6',
                index === 0 && 'left-0',
                index === SCHEDULE.length - 1 && 'right-0',
                index > 0 && index < SCHEDULE.length - 1 && 'left-1/2 -translate-x-1/2',
              )}
            >
              {t(`schedule.${step}.when`)}
            </span>
          </span>
        </div>
      ))}
    </div>
  );
}

/**
 * Hành trình cuộn "một từ": khung ghim giữa màn hình, cuộn tới đâu thẻ remember đi tới đó,
 * qua lịch ôn, đổi dạng qua các chế độ, rồi trời tối dần thành màn Mưa từ.
 * Chỉ dùng khi được phép chuyển động; bản tĩnh là các mục rời trong `LandingPage`.
 */
export function Journey() {
  const { t } = useTranslation('marketing');
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      const all = <T extends Element>(selector: string) => gsap.utils.toArray<T>(selector, root);
      const card = root.querySelector('[data-card]');
      const faces = all<HTMLElement>('[data-face]');
      const texts = all<HTMLElement>('[data-chapter]');
      const labels = all<HTMLElement>('[data-mode-label]');
      const gaps = all<HTMLElement>('[data-gap]');
      const fills = all<HTMLElement>('[data-fill]');

      gsap.set(faces.slice(1), { autoAlpha: 0 });
      gsap.set(texts.slice(1), { autoAlpha: 0, y: 40 });
      gsap.set(fills.slice(1), { scale: 0 });
      gsap.set(labels.slice(1), { opacity: 0.35 });

      // Thẻ trồi lên khi hero trôi đi, nối hai phần thành một nhịp.
      gsap.fromTo(
        '[data-visual]',
        { scale: 0.88, y: 80, autoAlpha: 0.4 },
        {
          scale: 1,
          y: 0,
          autoAlpha: 1,
          ease: 'none',
          scrollTrigger: { trigger: root, start: 'top bottom', end: 'top top', scrub: true },
        },
      );

      const swapText = (from: number) => {
        tl.to(texts[from] ?? [], { autoAlpha: 0, y: -40, duration: 0.6 });
        tl.to(texts[from + 1] ?? [], { autoAlpha: 1, y: 0, duration: 0.6 }, '<0.2');
      };

      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: root, start: 'top top', end: 'bottom bottom', scrub: 0.8 },
      });

      // Chương 1: lịch ôn giãn ra, mỗi mốc tới là thẻ nảy lên như vừa được ôn.
      tl.to(gaps, { flexGrow: (index: number) => GAP_GROWTH[index] ?? 1, duration: 3 }, 0);
      fills.slice(1).forEach((fill, index) => {
        const at = 0.6 + index;
        tl.to(fill, { scale: 1, duration: 0.3 }, at);
        tl.to(card, { scale: 1.06, duration: 0.15, yoyo: true, repeat: 1 }, at);
      });
      tl.to('[data-track]', { autoAlpha: 0, y: 30, duration: 0.6 }, '+=0.4');
      swapText(0);

      // Chương 2: thẻ quay nửa vòng, đổi mặt sang chế độ kế tiếp rồi quay về.
      faces.slice(1).forEach((next, index) => {
        tl.to(card, { rotateY: 90, duration: 0.5 }, '+=0.3');
        tl.set(faces[index] ?? [], { autoAlpha: 0 });
        tl.set(next, { autoAlpha: 1 });
        tl.to(labels[index] ?? [], { opacity: 0.35, duration: 0.2 }, '<');
        tl.to(labels[index + 1] ?? [], { opacity: 1, duration: 0.2 }, '<');
        tl.to(card, { rotateY: 0, duration: 0.5 });
      });

      // Chương 3: trời tối dần, thẻ bay lên thành nghĩa rơi trong màn Mưa từ.
      tl.to('[data-sky]', { autoAlpha: 1, duration: 1.2 }, '+=0.4');
      tl.to(card, { scale: 0.3, y: -160, autoAlpha: 0, duration: 1 }, '<');
      tl.fromTo(
        '[data-rain]',
        { autoAlpha: 0, scale: 0.94 },
        { autoAlpha: 1, scale: 1, duration: 1 },
        '<0.4',
      );
      swapText(1);
      tl.to({}, { duration: 0.8 });
    }, root);

    void document.fonts?.ready.then(() => ScrollTrigger.refresh());
    return () => ctx.revert();
  }, []);

  return (
    <section ref={ref} aria-labelledby="journey-heading" className="relative h-[650svh]">
      <div className="sticky top-0 h-svh overflow-hidden">
        <div data-sky aria-hidden className="landing-sky invisible absolute inset-0 opacity-0" />
        <div
          className={cn(
            wrap,
            'relative grid h-full grid-rows-[minmax(0,1fr)_auto] gap-6 pt-20 pb-8 lg:grid-cols-[1fr_1.1fr] lg:grid-rows-1 lg:items-center lg:gap-16 lg:pt-16 lg:pb-0',
          )}
        >
          <div
            data-visual
            className="relative min-h-64 perspective-[1200px] lg:order-2 lg:h-[70svh]"
          >
            <div aria-hidden className="landing-glow absolute inset-0" />
            <ScheduleTrack />
            <MorphCard />
            <div
              data-rain
              className="invisible absolute inset-0 overflow-hidden rounded-sheet border border-game-glow/25 opacity-0 shadow-raised"
            >
              <RainScene className="h-full sm:h-full" />
            </div>
          </div>

          <div className="relative min-h-72 sm:min-h-64 lg:order-1 lg:h-[70svh]">
            <div data-chapter className={chapter}>
              <h2 id="journey-heading" className="font-card text-card text-balance">
                {t('scheduleSection.title')}
              </h2>
              <p className="max-w-[52ch] text-text-muted">{t('scheduleSection.description')}</p>
            </div>
            <div data-chapter className={chapter}>
              <h2 className="font-card text-card text-balance">{t('modesSection.title')}</h2>
              <p className="max-w-[52ch] text-text-muted">{t('modesSection.description')}</p>
              <ol className="flex flex-wrap gap-x-4 gap-y-1 font-semibold">
                {FACES.map((mode) => (
                  <li key={mode} data-mode-label>
                    {t(`modes.${mode}.name`)}
                  </li>
                ))}
              </ol>
            </div>
            <div data-chapter className={cn(chapter, 'text-game-ink')}>
              <h2 className="font-card text-card text-balance">{t('gameSection.title')}</h2>
              <p className="max-w-[52ch] text-game-ink-muted">{t('gameSection.description')}</p>
              <ul className="hidden flex-col gap-2 text-small sm:flex">
                {GAME_POINTS.map(({ key, icon: Icon }) => (
                  <li key={key} className="flex items-center gap-2">
                    <Icon aria-hidden className="size-4 shrink-0 text-game-glow" />
                    {t(`gameSection.points.${key}`)}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
