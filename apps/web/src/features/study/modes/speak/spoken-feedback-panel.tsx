'use client';

import type { SpokenFeedback, SpokenIssue } from '@vocab/shared';
import { Lightbulb } from 'lucide-react';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';

const MESSAGE_KEYS = {
  same_sound: 'sameSound',
  missing_final: 'missingFinal',
  wrong_final: 'wrongFinal',
  extra_final: 'extraFinal',
  wrong_initial: 'wrongInitial',
  wrong_middle: 'wrongMiddle',
  missing_middle: 'missingMiddle',
  missing_word: 'missingWord',
  extra_word: 'extraWord',
  different_word: 'differentWord',
} as const;

type MessageKey = (typeof MESSAGE_KEYS)[SpokenIssue['kind']] | 'extraPlural' | 'wrongVowel';

/** Khoá câu ghi chú theo loại lỗi; vài loại tách nhỏ để lời khuyên đúng hơn. */
function messageKey(issue: SpokenIssue): MessageKey {
  if (issue.kind === 'extra_final' && issue.sound === 's') return 'extraPlural';
  if (issue.kind === 'wrong_middle' && issue.vowel) return 'wrongVowel';
  return MESSAGE_KEYS[issue.kind];
}

/** Từ cần đọc, tô đậm đoạn đọc sai. */
function MarkedWord({ word, range }: { word: string; range: [number, number] }) {
  const [start, end] = range;
  return (
    <>
      {word.slice(0, start)}
      <mark className="rounded-sm bg-highlight px-0.5 text-highlight-fg">
        {word.slice(start, end)}
      </mark>
      {word.slice(end)}
    </>
  );
}

/**
 * Chỉ ra chỗ đọc sai sau mỗi lần nói: tô đoạn sai trong từ, nói cần âm nào và máy nghe ra gì,
 * kèm mẹo đặt lưỡi, môi. Đọc đúng mà máy ghi cách viết khác (two thành to) thì giải thích một dòng.
 */
export function SpokenFeedbackPanel({
  feedback,
  lang,
}: {
  feedback: SpokenFeedback;
  lang: string;
}) {
  const { t } = useTranslation('study');
  const titleId = useId();
  const [first] = feedback.issues;
  if (!first) return null;

  if (feedback.isCorrect) {
    return first.kind === 'same_sound' ? (
      <p className="text-small text-text-muted">
        {t('speak.feedback.sameSound', { heard: first.heardPart ?? '', expected: first.word })}
      </p>
    ) : null;
  }

  return (
    <section
      aria-labelledby={titleId}
      className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4"
    >
      <h2 id={titleId} className="flex items-center gap-2 text-small font-semibold">
        <Lightbulb aria-hidden className="size-4 shrink-0 text-primary" />
        {t('speak.feedback.title')}
      </h2>
      <ul className="flex flex-col gap-3">
        {feedback.issues.map((issue, index) => (
          <li key={index} className="flex flex-col gap-1">
            {issue.range ? (
              <span lang={lang} className="font-card text-h3">
                <MarkedWord word={issue.word} range={issue.range} />
              </span>
            ) : null}
            <span>
              {t(`speak.feedback.${messageKey(issue)}`, {
                part: issue.expectedPart ?? '',
                heard: issue.heardPart ?? '',
                word: issue.word,
              })}
            </span>
            {issue.sound ? (
              <span className="text-small text-text-muted">
                {t(`speak.feedback.tips.${issue.sound}`)}
              </span>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
