'use client';

import { X } from 'lucide-react';
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { ConfirmDialog } from '@/components/common/confirm-dialog';
import { FormError } from '@/components/common/form-message';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { revealFirstError } from '@/lib/reveal-error';
import { watchKeyboard } from '@/lib/use-typing-focus';
import { cn } from '@/lib/utils';
import { useTranslation } from 'react-i18next';

interface FormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: ReactNode;
  submitLabel: string;
  cancelLabel?: string;
  /** Đang gửi: nút gửi hiện vòng quay, không đóng được hộp thoại. */
  pending?: boolean;
  /** Lỗi từ máy chủ, hiện ngay trên chân hộp thoại. */
  error?: string | null;
  /** Đã nhập gì đó: đóng thì hỏi lại để không mất nội dung. */
  dirty?: boolean;
  /** Ví dụ `handleSubmit(save)` của react-hook-form. */
  onSubmit: (event: FormEvent<HTMLFormElement>) => void | Promise<void>;
  /** `lg` cho form có danh sách hoặc hai cột, ví dụ giao bài. */
  size?: 'md' | 'lg';
  /** Ghi chú tóm tắt nằm bên trái nút hành động ở chân hộp thoại (trên desktop). */
  footerNote?: ReactNode;
  /** Ẩn nút gửi chính khi chưa đủ điều kiện hiển thị form (ví dụ chưa có bộ từ nào). */
  hideSubmit?: boolean;
  children: ReactNode;
}

const FIRST_FIELD =
  'input:not([type=hidden]):not([disabled]), textarea:not([disabled]), select:not([disabled]), [data-autofocus]';

/**
 * Form ngắn trong hộp thoại: tạo lớp, đổi tên, giao bài. Thay cho việc chèn form vào trang làm
 * xô lệch bố cục. Cao theo nội dung; dưới 640 px là tấm đáy, nút gửi luôn ở chân.
 */
export function FormDialog({
  open,
  onOpenChange,
  title,
  description,
  submitLabel,
  cancelLabel,
  pending = false,
  error,
  dirty = false,
  onSubmit,
  size = 'md',
  footerNote,
  hideSubmit = false,
  children,
}: FormDialogProps) {
  const titleId = useId();
  const descriptionId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const { t } = useTranslation();
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  // Đang chạm vào ô tìm (combobox) trên điện thoại thì ẩn chân dialog để chừa chỗ cho kết quả.
  // Dùng pointerdown thay vì focus, vì dialog tự focus ô đầu tiên khi mở.
  const [searching, setSearching] = useState(false);

  // Tắt bàn phím (nút back, "Xong") thì ô tìm vẫn giữ focus, nên đo viewport để hiện lại chân dialog.
  useEffect(() => {
    if (!searching) return;
    let keyboardShown = false;
    return watchKeyboard((open) => {
      if (open) keyboardShown = true;
      else if (keyboardShown) setSearching(false);
    });
  }, [searching]);

  const requestClose = () => {
    if (pending) {
      return;
    }
    if (dirty) {
      setConfirmDiscard(true);
      return;
    }
    onOpenChange(false);
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    // Sự kiện React vẫn lan qua portal tới form cha của trang.
    event.stopPropagation();
    void Promise.resolve(onSubmit(event)).finally(() => revealFirstError(formRef.current));
  };

  return (
    <>
      <Dialog
        open={open}
        onRequestClose={requestClose}
        labelledBy={titleId}
        describedBy={description ? descriptionId : undefined}
        initialFocus={() =>
          typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches
            ? null
            : (formRef.current?.querySelector<HTMLElement>(FIRST_FIELD) ?? null)
        }
        layout="sheet"
        size={size}
      >
        <form
          ref={formRef}
          onSubmit={submit}
          onPointerDown={(event) => {
            if (event.pointerType !== 'mouse' && isCombobox(event.target)) setSearching(true);
          }}
          onClick={(event) => {
            // Chọn xong một mục trong danh sách tìm kiếm (Combobox) thì hiện lại chân dialog ngay,
            // vì nút chọn dùng preventDefault ở mousedown nên ô nhập không tự blur.
            if (searching && isComboboxOption(event.target)) setSearching(false);
          }}
          onKeyDown={(event) => {
            if (
              searching &&
              isCombobox(event.target) &&
              (event.key === 'Enter' || event.key === 'Escape')
            ) {
              setSearching(false);
            }
          }}
          onBlur={(event) => {
            if (isCombobox(event.target)) setSearching(false);
          }}
          noValidate
          className="flex max-h-[inherit] flex-col"
        >
          <div className="flex items-start gap-3 border-b border-border px-6 pt-5 pb-4">
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <h2 id={titleId} className="text-h3 wrap-anywhere">
                {title}
              </h2>
              {description ? (
                <div id={descriptionId} className="text-small text-text-muted">
                  {description}
                </div>
              ) : null}
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={t('actions.close')}
              disabled={pending}
              onClick={requestClose}
              className="-mt-2 -mr-3 shrink-0"
            >
              <X aria-hidden className="size-5" />
            </Button>
          </div>
          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-6 py-5">
            {children}
          </div>
          <div
            className={cn(
              'flex flex-col gap-3 border-t border-border px-6 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]',
              searching && 'max-sm:hidden',
            )}
          >
            {error ? <FormError>{error}</FormError> : null}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              {footerNote ? (
                <div className="min-w-0 text-small text-text-muted">{footerNote}</div>
              ) : (
                <div className="hidden sm:block" />
              )}
              <div
                className={cn(
                  'gap-2 sm:flex sm:justify-end',
                  hideSubmit ? 'flex justify-end' : 'grid grid-cols-2',
                )}
              >
                <Button type="button" variant="secondary" disabled={pending} onClick={requestClose}>
                  {cancelLabel ?? t('actions.cancel')}
                </Button>
                {hideSubmit ? null : (
                  <Button type="submit" loading={pending}>
                    {submitLabel}
                  </Button>
                )}
              </div>
            </div>
          </div>
        </form>
      </Dialog>
      <ConfirmDialog
        open={confirmDiscard}
        onOpenChange={setConfirmDiscard}
        title={t('formDialog.discardTitle')}
        description={t('formDialog.discardDescription')}
        confirmLabel={t('formDialog.discard')}
        cancelLabel={t('formDialog.keepEditing')}
        onConfirm={() => {
          setConfirmDiscard(false);
          onOpenChange(false);
        }}
      />
    </>
  );
}

function isCombobox(target: EventTarget): boolean {
  return target instanceof HTMLElement && target.getAttribute('role') === 'combobox';
}

function isComboboxOption(target: EventTarget): boolean {
  return target instanceof HTMLElement && target.closest('[role="option"]') !== null;
}
