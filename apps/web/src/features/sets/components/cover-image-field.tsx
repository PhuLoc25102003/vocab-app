'use client';

import { useQuery } from '@tanstack/react-query';
import type { SetFormInput, SetFormValues } from '@vocab/shared';
import { useController, useWatch, type Control } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { getUploadConfig, uploadKeys } from '@/lib/uploads';
import { ImagePicker } from './image-picker';
import { PasteHint } from './paste-hint';

interface CoverImageFieldProps {
  control: Control<SetFormInput, unknown, SetFormValues>;
  error?: string;
}

/**
 * Ảnh bìa của bộ từ, tìm sẵn theo tên bộ.
 * Kho ảnh và tìm ảnh đều tắt thì chỉ còn xem và gỡ ảnh đang có.
 */
export function CoverImageField({ control, error }: CoverImageFieldProps) {
  const { t } = useTranslation('sets');
  const uploads = useQuery({
    queryKey: uploadKeys.config,
    queryFn: getUploadConfig,
    staleTime: 5 * 60_000,
  });
  const canUpload = uploads.data?.images === true;
  const canSearch = uploads.data?.imageSearch === true;
  const title = useWatch({ control, name: 'title' });
  const { field } = useController({ control, name: 'coverImageUrl' });
  const coverUrl = field.value ?? null;

  if (!coverUrl && !canUpload && !canSearch) return null;

  return (
    <ImagePicker
      value={coverUrl}
      onChange={field.onChange}
      label={t('cover.label')}
      alt={t('cover.alt')}
      addLabel={t('cover.add')}
      changeLabel={t('cover.change')}
      searchQuery={title?.trim() ?? ''}
      canUpload={canUpload}
      canSearch={canSearch}
      error={error}
      hint={
        canUpload ? (
          <PasteHint keyboard={t('cover.hintWithPaste')} touch={t('cover.hint')} />
        ) : (
          t('cover.hint')
        )
      }
      frameClassName="md:aspect-video"
      imageWidth={960}
      className="min-w-0 md:flex-4"
    />
  );
}
