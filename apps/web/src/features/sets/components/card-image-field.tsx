'use client';

import type { SetFormInput, SetFormValues } from '@vocab/shared';
import { useController, useWatch, type Control } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { ImagePicker } from './image-picker';

interface CardImageFieldProps {
  control: Control<SetFormInput, unknown, SetFormValues>;
  index: number;
  canUpload: boolean;
  canSearch: boolean;
  error?: string;
}

/** Ảnh của một thẻ, tìm sẵn theo từ của thẻ. */
export function CardImageField({ control, index, ...props }: CardImageFieldProps) {
  const { t } = useTranslation('sets');
  const number = index + 1;
  const term = useWatch({ control, name: `cards.${index}.term` });
  const { field } = useController({ control, name: `cards.${index}.imageUrl` });

  return (
    <ImagePicker
      value={field.value ?? null}
      onChange={field.onChange}
      label={t('image.label')}
      alt={t('image.alt', { number })}
      addLabel={t('image.addFor', { number })}
      changeLabel={t('image.changeFor', { number })}
      searchQuery={term || ''}
      frameClassName="md:aspect-4/3"
      imageWidth={480}
      className="md:w-44"
      {...props}
    />
  );
}
