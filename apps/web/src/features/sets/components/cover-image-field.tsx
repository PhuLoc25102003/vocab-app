'use client';

import { useQuery } from '@tanstack/react-query';
import { IMAGE_CONTENT_TYPES, type SetFormInput, type SetFormValues } from '@vocab/shared';
import { ImagePlus, Search, Upload, X } from 'lucide-react';
import { useRef, useState, type ChangeEvent } from 'react';
import { useController, useWatch, type Control } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { ImageSearchDialog } from '@/components/common/image-search-dialog';
import { Button } from '@/components/ui/button';
import { optimizeImageUrl } from '@/lib/cloudinary';
import { formErrorMessage } from '@/lib/form-errors';
import { HttpError } from '@/lib/http';
import {
  checkImageFile,
  getUploadConfig,
  ImageTooLargeError,
  uploadCardImage,
  uploadKeys,
} from '@/lib/uploads';
import { translateValidation } from '@/lib/validation-message';

interface CoverImageFieldProps {
  control: Control<SetFormInput, unknown, SetFormValues>;
  error?: string;
}

/**
 * Ảnh bìa của bộ từ: tìm trên Unsplash / Pixabay theo tên bộ hoặc tải từ máy.
 * Kho ảnh và tìm ảnh đều tắt thì chỉ còn xem và gỡ ảnh đang có.
 */
export function CoverImageField({ control, error }: CoverImageFieldProps) {
  const { t } = useTranslation('sets');
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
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
  const message = uploadError ?? translateValidation(error);

  if (!coverUrl && !canUpload && !canSearch) return null;

  const choose = (url: string | null) => {
    setUploadError(null);
    field.onChange(url);
  };

  const onFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const problem = checkImageFile(file);
    setUploadError(problem && t(problem));
    if (problem) return;
    setUploading(true);
    try {
      choose(await uploadCardImage(file));
    } catch (failure) {
      setUploadError(
        failure instanceof ImageTooLargeError
          ? t('image.tooLarge')
          : failure instanceof HttpError
            ? formErrorMessage(failure)
            : t('image.uploadFailed'),
      );
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <span className="text-small font-medium">{t('cover.label')}</span>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative aspect-video w-full shrink-0 overflow-hidden rounded-lg border border-border bg-primary-soft sm:w-48">
          {coverUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={optimizeImageUrl(coverUrl, 640)}
              alt={t('cover.alt')}
              loading="lazy"
              decoding="async"
              className="size-full object-cover"
            />
          ) : (
            <span
              aria-hidden
              className="flex size-full items-center justify-center border-2 border-dashed border-primary/30 text-primary"
            >
              <ImagePlus className="size-8" />
            </span>
          )}
        </div>
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap gap-2">
            {canSearch ? (
              <Button type="button" variant="secondary" onClick={() => setSearchOpen(true)}>
                <Search aria-hidden className="size-4 text-primary" />
                {t(coverUrl ? 'image.searchAnother' : 'cover.search')}
              </Button>
            ) : null}
            {canUpload ? (
              <Button
                type="button"
                variant="secondary"
                loading={uploading}
                onClick={() => inputRef.current?.click()}
              >
                <Upload aria-hidden className="size-4 text-text-muted" />
                {t(uploading ? 'image.uploading' : 'image.uploadFromDevice')}
              </Button>
            ) : null}
            {coverUrl && !uploading ? (
              <Button
                type="button"
                variant="secondary"
                className="text-danger hover:bg-danger-soft hover:text-danger"
                onClick={() => choose(null)}
              >
                <X aria-hidden className="size-4" />
                {t('cover.remove')}
              </Button>
            ) : null}
          </div>
          {message ? (
            <p role="alert" className="text-small text-danger">
              {message}
            </p>
          ) : (
            <p className="text-small text-text-muted">{t('cover.hint')}</p>
          )}
        </div>
      </div>
      {canUpload ? (
        <input
          ref={inputRef}
          type="file"
          accept={IMAGE_CONTENT_TYPES.join(',')}
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={(event) => void onFile(event)}
        />
      ) : null}
      {canSearch ? (
        <ImageSearchDialog
          open={searchOpen}
          onOpenChange={setSearchOpen}
          initialQuery={title?.trim() ?? ''}
          onSelectImage={choose}
        />
      ) : null}
    </div>
  );
}
