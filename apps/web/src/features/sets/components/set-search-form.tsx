'use client';

import { publicSetQuerySchema } from '@vocab/shared';
import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useDebouncedSearch } from '@/lib/use-debounced-search';
import { useTranslation } from 'react-i18next';

const MAX_QUERY_LENGTH = 100;
export const QUERY_FIELD = 'q';

export function toQuery(value: string | null): string {
  const q = publicSetQuerySchema.shape.q.safeParse(value ?? undefined);
  return q.success ? (q.data ?? '') : '';
}

interface SetSearchFormProps {
  id: string;
  value: string;
  onSearch: (value: string) => void;
}

export function SetSearchForm({ id, value, onSearch }: SetSearchFormProps) {
  const { t } = useTranslation('sets');
  const { draft, setDraft, submit } = useDebouncedSearch(value, onSearch);

  return (
    <form
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      className="relative w-full"
    >
      <label htmlFor={id} className="sr-only">
        {t('search.label')}
      </label>
      <Search
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-muted"
      />
      <Input
        id={id}
        name={QUERY_FIELD}
        type="search"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        maxLength={MAX_QUERY_LENGTH}
        placeholder={t('search.placeholder')}
        className="w-full pl-9"
      />
    </form>
  );
}
