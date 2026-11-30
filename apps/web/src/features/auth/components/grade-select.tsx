'use client';

import { GRADES } from '@vocab/shared';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Select } from '@/components/ui/select';
import { useChangeGrade } from '../hooks/use-account';

/** Chọn lớp đang học, lưu ngay khi đổi. */
export function GradeSelect({ value, id }: { value: number | null; id?: string }) {
  const { t } = useTranslation('account');
  const change = useChangeGrade();
  return (
    <div className="w-full sm:w-44">
      <Select
        id={id}
        aria-label={t('grade.label')}
        value={value ?? ''}
        disabled={change.isPending}
        onChange={(event) => {
          const next = event.target.value ? Number(event.target.value) : null;
          change.mutate(next, {
            onSuccess: () => toast.success(t('grade.saved')),
            onError: () => toast.error(t('grade.failed')),
          });
        }}
      >
        <option value="">{t('grade.none')}</option>
        {GRADES.map((grade) => (
          <option key={grade} value={grade}>
            {t('grade.option', { grade })}
          </option>
        ))}
      </Select>
    </div>
  );
}
