'use client';

import { useQuery } from '@tanstack/react-query';
import { IMAGE_CONTENT_TYPES, type SetFormInput, type SetFormValues } from '@vocab/shared';
import { ClipboardPaste, ImagePlus, Search, Upload, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { useController, useWatch, type Control } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { ImageSearchDialog } from '@/components/common/image-search-dialog';
import { Button } from '@/components/ui/button';
import { optimizeImageUrl } from '@/lib/cloudinary';
import { getUploadConfig, uploadKeys } from '@/lib/uploads';
import { translateValidation } from '@/lib/validation-message';
import { PasteHint } from './paste-hint';
import { useImageUpload } from '../hooks/use-image-upload';

interface CoverImageFieldProps {
  control: Control<SetFormInput, unknown, SetFormValues>;
  error?: string;
}

/**
 * Ảnh bìa của bộ từ: tìm trên Unsplash / Pixabay theo tên bộ, tải từ máy
 * hoặc dán từ bộ nhớ tạm.
 * Kho ảnh và tìm ảnh đều tắt thì chỉ còn xem và gỡ ảnh đang có.
 */
export function CoverImageField({ control, error }: CoverImageFieldProps) {
  const { t } = useTranslation('sets');
  const inputRef = useRef<HTMLInputElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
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
  const {
    uploading,
    error: uploadError,
    canPaste,
    choose,
    onFileChange,
    pasteFromClipboard,
  } = useImageUpload({ enabled: canUpload, fieldRef, onChange: field.onChange });
  const message = uploadError ?? translateValidation(error);

  if (!coverUrl && !canUpload && !canSearch) return null;

  return (
    <div ref={fieldRef} className="flex flex-col gap-2">
      <span className="text-small font-medium">{t('cover.label')}</span>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        {/* Nhận focus để bấm vào khung rồi Ctrl+V được ngay. */}
        <div
          {...(canUpload
            ? { role: 'group', tabIndex: 0, 'aria-label': t('cover.pasteFrame') }
            : {})}
          className="relative aspect-video w-full shrink-0 overflow-hidden rounded-lg border border-border bg-primary-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:w-48"
        >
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
            {canPaste ? (
              <Button
                type="button"
                variant="secondary"
                disabled={uploading}
                onClick={() => void pasteFromClipboard()}
              >
                <ClipboardPaste aria-hidden className="size-4 text-text-muted" />
                {t('image.paste')}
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
            <p className="text-small text-text-muted">
              {canUpload ? (
                <PasteHint
                  keyboard={t('cover.hintWithPaste')}
                  touch={t(canPaste ? 'cover.hintWithPasteTouch' : 'cover.hint')}
                />
              ) : (
                t('cover.hint')
              )}
            </p>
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
          onChange={onFileChange}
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
