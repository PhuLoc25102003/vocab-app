'use client';

import { useMutation, useQuery } from '@tanstack/react-query';
import { AI_FILL_MAX_CARDS, aiFillCardsSchema, type AiFilledCard } from '@vocab/shared';
import { Sparkles } from 'lucide-react';
import { useId, useState, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { TextareaField } from '@/components/common/form-field';
import { Button } from '@/components/ui/button';
import { formErrorMessage } from '@/lib/form-errors';
import { translateValidation } from '@/lib/validation-message';
import { fillCardsWithAi, getAiConfig } from '../api';
import { setKeys } from '../query-keys';

interface AiFillPanelProps {
  termLang: string;
  defLang: string;
  /** Đưa thẻ vào form, trả về số thẻ thật sự được thêm (bỏ từ đã có). */
  onFilled: (cards: AiFilledCard[]) => number;
}

/**
 * Ô "Điền bằng AI" trong form bộ từ: học sinh gõ tự do các từ, cụm từ cần học, AI điền nghĩa,
 * phiên âm, ví dụ vào danh sách thẻ để kiểm tra trước khi lưu. Máy chủ chưa bật AI thì ẩn hẳn.
 * Nằm trong form bộ từ nên không dùng thẻ `form` lồng nhau; nút là `type="button"`.
 */
export function AiFillPanel({ termLang, defLang, onFilled }: AiFillPanelProps) {
  const { t } = useTranslation('sets');
  const titleId = useId();
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [remaining, setRemaining] = useState<number | null>(null);
  const config = useQuery({ queryKey: setKeys.aiConfig, queryFn: getAiConfig, staleTime: 300_000 });
  const fill = useMutation({
    mutationFn: fillCardsWithAi,
    onSuccess: ({ cards, remainingToday }) => {
      setRemaining(remainingToday);
      if (cards.length === 0) {
        setError(t('aiFill.nothingFound'));
        return;
      }
      const added = onFilled(cards);
      if (added === 0) {
        setError(t('aiFill.allExisting'));
        return;
      }
      setText('');
      toast.success(t('aiFill.added', { count: added }), {
        description: t('aiFill.checkBeforeSave'),
      });
    },
    onError: (failure) => setError(formErrorMessage(failure)),
  });

  if (!config.data?.fillCards) {
    return null;
  }

  const submit = () => {
    const parsed = aiFillCardsSchema.shape.text.safeParse(text);
    if (!parsed.success) {
      setError(translateValidation(parsed.error.issues[0]?.message ?? ''));
      return;
    }
    setError(null);
    fill.mutate({ text: parsed.data, termLang, defLang });
  };
  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      submit();
    }
  };

  const status = fill.isPending
    ? t('aiFill.working')
    : remaining !== null
      ? t('aiFill.remaining', { count: remaining })
      : t('aiFill.limit', { max: AI_FILL_MAX_CARDS });

  return (
    <section
      aria-labelledby={titleId}
      className="glass-surface flex flex-col gap-4 rounded-xl border border-border p-5"
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden
          className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary"
        >
          <Sparkles className="size-5" />
        </span>
        <div className="flex min-w-0 flex-col gap-1">
          <h2 id={titleId} className="text-h3 font-semibold text-text">
            {t('aiFill.title')}
          </h2>
          <p className="max-w-[65ch] text-small text-text-muted">{t('aiFill.description')}</p>
        </div>
      </div>
      <TextareaField
        label={t('aiFill.label')}
        hint={t('aiFill.hint')}
        rows={5}
        lang={termLang}
        className="max-h-80 min-h-32 field-sizing-content"
        placeholder={t('aiFill.placeholder')}
        value={text}
        error={error ?? undefined}
        disabled={fill.isPending}
        onChange={(event) => {
          setText(event.target.value);
          if (error) setError(null);
        }}
        onKeyDown={onKeyDown}
      />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Button type="button" loading={fill.isPending} onClick={submit} className="sm:w-auto">
          <Sparkles aria-hidden className="size-4" />
          {t('aiFill.submit')}
        </Button>
        <p aria-live="polite" className="text-small text-text-muted">
          {status}
        </p>
      </div>
    </section>
  );
}
