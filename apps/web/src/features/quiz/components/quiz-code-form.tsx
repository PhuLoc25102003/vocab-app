'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { quizCodeFormSchema, quizPath, readQuizCode } from '@vocab/shared';
import { KeyRound } from 'lucide-react';
import type { Route } from 'next';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { FormField } from '@/components/common/form-field';
import { Button } from '@/components/ui/button';

/** Học sinh nhìn mã trên bảng rồi gõ vào; dán cả link cũng được. */
export function QuizCodeForm() {
  const { t } = useTranslation('quiz');
  const router = useRouter();
  const form = useForm<{ code: string }>({
    resolver: zodResolver(quizCodeFormSchema),
    defaultValues: { code: '' },
  });
  return (
    <section
      aria-labelledby="quiz-code-title"
      className="glass-surface mx-auto flex w-full max-w-lg flex-col gap-5 rounded-xl border border-border p-6 sm:p-8"
    >
      <span className="flex size-12 items-center justify-center rounded-full bg-primary-soft text-primary">
        <KeyRound aria-hidden className="size-6" />
      </span>
      <div className="flex flex-col gap-2">
        <h1 id="quiz-code-title" className="text-h1">
          {t('code.title')}
        </h1>
        <p className="text-text-muted">{t('code.description')}</p>
      </div>
      <form
        noValidate
        onSubmit={(event) =>
          void form.handleSubmit(({ code }) => router.push(quizPath(code) as Route))(event)
        }
        className="flex flex-col gap-4"
      >
        <FormField
          label={t('code.label')}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          className="text-center font-mono text-h2 tracking-[0.25em] uppercase"
          error={form.formState.errors.code?.message}
          {...form.register('code', { setValueAs: (value: string) => readQuizCode(value) })}
          onPaste={(event) => {
            const pasted = event.clipboardData.getData('text');
            const found = readQuizCode(pasted);
            if (found !== pasted) {
              event.preventDefault();
              form.setValue('code', found, { shouldDirty: true });
            }
          }}
        />
        <Button type="submit">{t('code.submit')}</Button>
      </form>
    </section>
  );
}
