'use client';

import type { SpokenFeedback, SpokenIssue } from '@vocab/shared';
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

function IssueText({ issue, lang }: { issue: SpokenIssue; lang: string }) {
  const { t } = useTranslation('study');
  return (
    <>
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
    </>
  );
}

/**
 * Chỉ ra chỗ cần sửa trước tiên: tô đoạn sai trong từ, nói cần âm nào và một mẹo đặt lưỡi, môi.
 * Mỗi lần chỉ sửa một chỗ; các chỗ khác gập lại để màn hình không dài ra. Đọc đúng mà máy ghi
 * cách viết khác (two thành to) thì giải thích một dòng.
 */
export function SpokenFeedbackPanel({
  feedback,
  lang,
}: {
  feedback: SpokenFeedback;
  lang: string;
}) {
  const { t } = useTranslation('study');
  const [first, ...rest] = feedback.issues;
  if (!first) return null;

  if (feedback.isCorrect) {
    return first.kind === 'same_sound' ? (
      <p className="text-small text-text-muted">
        {t('speak.feedback.sameSound', { heard: first.heardPart ?? '', expected: first.word })}
      </p>
    ) : null;
  }

  return (
    <section aria-label={t('speak.feedback.title')} className="flex flex-col gap-1">
      <IssueText issue={first} lang={lang} />
      {first.sound ? (
        <span className="text-small text-text-muted">
          {t(`speak.feedback.tips.${first.sound}`)}
        </span>
      ) : null}
      {rest.length > 0 ? (
        <details className="text-small">
          <summary className="flex min-h-11 cursor-pointer items-center font-medium underline underline-offset-4">
            {t('speak.feedback.more', { count: rest.length })}
          </summary>
          <ul className="flex flex-col gap-2">
            {rest.map((issue, index) => (
              <li key={index} className="flex flex-col gap-0.5">
                <IssueText issue={issue} lang={lang} />
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </section>
  );
}
