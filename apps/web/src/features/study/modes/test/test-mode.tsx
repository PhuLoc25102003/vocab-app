'use client';

import type { Question } from '@vocab/shared';
import { useEffect, useRef, useState } from 'react';
import type { StudyModeProps } from '../views';
import { QuestionPaper } from './question-paper';

/**
 * Một phần của bài kiểm tra: hiện mọi câu cùng lúc, không chấm từng câu.
 * Nộp bài thì gửi đáp án của cả phần, câu bỏ trống tính là sai, server chấm và trả kết quả.
 */
export function TestModeView({ question, round, languages, onAnswer }: StudyModeProps) {
  const [items] = useState<Question[]>(() => (round?.length ? round : [question]));
  const [values, setValues] = useState<Record<string, string>>({});
  const shownAt = useRef(0);
  const submitted = useRef(false);

  useEffect(() => {
    shownAt.current = Date.now();
  }, []);

  const submit = () => {
    if (submitted.current) {
      return;
    }
    submitted.current = true;
    const timeMs = Math.round((Date.now() - shownAt.current) / items.length);
    for (const item of items) {
      onAnswer({ questionId: item.id, value: values[item.id]?.trim() ?? '', timeMs });
    }
  };

  return (
    <QuestionPaper
      items={items}
      languages={languages}
      values={values}
      onChange={(id, value) => setValues((current) => ({ ...current, [id]: value }))}
      onSubmit={submit}
    />
  );
}
