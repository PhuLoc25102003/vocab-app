'use client';

import { IMAGE_CONTENT_TYPES } from '@vocab/shared';
import {
  ClipboardPaste,
  ImagePlus,
  LoaderCircle,
  Pencil,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ImageSearchDialog } from '@/components/common/image-search-dialog';
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '@/components/ui/menu';
import { optimizeImageUrl } from '@/lib/cloudinary';
import { cn } from '@/lib/utils';
import { translateValidation } from '@/lib/validation-message';
import { useImageUpload } from '../hooks/use-image-upload';

interface ImagePickerProps {
  value: string | null;
  onChange: (url: string | null) => void;
  label: string;
  alt: string;
  /** Tên nút cho trình đọc màn hình, nói rõ ảnh thuộc về đâu. */
  addLabel: string;
  changeLabel: string;
  /** Từ khoá điền sẵn khi mở hộp tìm ảnh. */
  searchQuery: string;
  canUpload: boolean;
  canSearch: boolean;
  hint?: ReactNode;
  error?: string;
  /** Tỉ lệ khung ảnh từ `md`, mặc định rộng hết ô. */
  frameClassName: string;
  /** Bề rộng ảnh tải về (px), khoảng gấp đôi khung để nét trên màn hình mật độ cao. */
  imageWidth: number;
  className?: string;
}

/**
 * Ô chọn ảnh dùng chung cho ảnh thẻ và ảnh bìa. Khung ảnh là nút duy nhất, bấm vào mở menu
 * tìm, tải, dán, gỡ ảnh. Dưới `md` là một hàng gọn, từ `md` là khung ảnh.
 */
export function ImagePicker({
  value,
  onChange,
  label,
  alt,
  addLabel,
  changeLabel,
  searchQuery,
  canUpload,
  canSearch,
  hint,
  error,
  frameClassName,
  imageWidth,
  className,
}: ImagePickerProps) {
  const { t } = useTranslation('sets');
  const fieldRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const {
    uploading,
    error: uploadError,
    canPaste,
    choose,
    onFileChange,
    pasteFromClipboard,
    handlePaste,
  } = useImageUpload({ enabled: canUpload, fieldRef, onChange });
  const message = uploadError ?? translateValidation(error);

  return (
    <div ref={fieldRef} className={cn('flex flex-col gap-1.5', className)}>
      <span className="text-small font-medium">{label}</span>
      <div className="flex flex-col gap-2">
        <Menu open={menuOpen} onOpenChange={setMenuOpen}>
          <MenuTrigger asChild>
            <button
              type="button"
              aria-label={value ? changeLabel : addLabel}
              aria-busy={uploading || undefined}
              className={cn(
                'group relative flex min-h-16 w-full shrink-0 cursor-pointer items-center gap-3 overflow-hidden rounded-lg border border-border-strong bg-surface p-2 text-left text-small font-medium transition-colors duration-fast ease-standard hover:border-primary hover:bg-primary-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary data-[state=open]:border-primary',
                value ? 'md:p-0' : 'border-dashed md:flex-col md:justify-center md:gap-1',
                frameClassName,
              )}
            >
              {value ? (
                <span className="relative aspect-4/3 w-20 shrink-0 overflow-hidden rounded-md bg-bg md:absolute md:inset-0 md:aspect-auto md:w-full md:rounded-none">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={optimizeImageUrl(value, imageWidth)}
                    alt={alt}
                    loading="lazy"
                    decoding="async"
                    className="size-full object-cover"
                  />
                  {uploading ? (
                    <span className="absolute inset-0 flex items-center justify-center bg-scrim/60 text-on-scrim">
                      <Spinner />
                    </span>
                  ) : null}
                </span>
              ) : (
                <span className="flex size-11 shrink-0 items-center justify-center text-primary">
                  {uploading ? <Spinner /> : <ImagePlus aria-hidden className="size-6" />}
                </span>
              )}
              <span className={cn(value && 'md:hidden')}>
                {t(uploading ? 'image.uploading' : value ? 'image.change' : 'image.add')}
              </span>
              {value ? (
                <span className="mr-1 ml-auto flex size-8 items-center justify-center rounded-full text-text-muted md:absolute md:right-2 md:bottom-2 md:m-0 md:bg-scrim/60 md:text-on-scrim md:group-hover:bg-scrim/90">
                  <Pencil aria-hidden className="size-4" />
                </span>
              ) : null}
            </button>
          </MenuTrigger>
          <MenuContent
            align="start"
            // Menu nằm ngoài khung thẻ trong DOM nên phải tự nhận Ctrl+V.
            onPaste={(event) => {
              if (handlePaste(event.nativeEvent)) setMenuOpen(false);
            }}
          >
            {canSearch ? (
              <MenuItem onSelect={() => setSearchOpen(true)}>
                <Search aria-hidden className="size-4 text-text-muted" />
                {t(value ? 'image.searchAnother' : 'image.searchOnline')}
              </MenuItem>
            ) : null}
            {canUpload ? (
              <MenuItem onSelect={() => inputRef.current?.click()}>
                <Upload aria-hidden className="size-4 text-text-muted" />
                {t('image.uploadFromDevice')}
              </MenuItem>
            ) : null}
            {canPaste ? (
              <MenuItem onSelect={() => void pasteFromClipboard()}>
                <ClipboardPaste aria-hidden className="size-4 text-text-muted" />
                {t('image.paste')}
                <kbd
                  aria-hidden
                  className="ml-auto font-sans text-small text-text-muted pointer-coarse:hidden"
                >
                  Ctrl+V
                </kbd>
              </MenuItem>
            ) : null}
            {value ? (
              <>
                {canSearch || canUpload ? <MenuSeparator /> : null}
                <MenuItem danger onSelect={() => choose(null)}>
                  <Trash2 aria-hidden className="size-4" />
                  {t('image.remove')}
                </MenuItem>
              </>
            ) : null}
          </MenuContent>
        </Menu>
        {hint ? <p className="text-small text-text-muted">{hint}</p> : null}
      </div>
      <span role="status" className="sr-only">
        {uploading ? t('image.uploading') : null}
      </span>
      {message ? (
        <p role="alert" className="text-small text-danger">
          {message}
        </p>
      ) : null}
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
          initialQuery={searchQuery}
          onSelectImage={choose}
        />
      ) : null}
    </div>
  );
}

function Spinner() {
  return <LoaderCircle aria-hidden className="size-6 animate-spin motion-reduce:animate-none" />;
}
