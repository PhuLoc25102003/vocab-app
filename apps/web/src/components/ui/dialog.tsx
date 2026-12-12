'use client';

import { useEffect, useRef, useSyncExternalStore, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/utils';

interface DialogProps {
  open: boolean;
  /** Người dùng muốn đóng bằng Esc hoặc bấm nền. Nơi dùng quyết định có đóng hay không. */
  onRequestClose: () => void;
  labelledBy: string;
  describedBy?: string;
  /** Phần tử nhận focus khi mở. Không có thì trình duyệt chọn phần tử đầu tiên bấm được. */
  initialFocus?: RefObject<HTMLElement | null> | (() => HTMLElement | null);
  /**
   * `sheet`: dưới 640 px là tấm đáy rộng hết màn hình, cao theo nội dung; từ 640 px căn giữa
   * theo `size`. Hợp với form.
   */
  layout?: 'centered' | 'sheet';
  /** Bề rộng của `sheet` từ 640 px: `md` 560 px, `lg` 720 px cho form có danh sách hoặc hai cột. */
  size?: 'md' | 'lg';
  className?: string;
  children: ReactNode;
}

const subscribeNothing = () => () => undefined;

function DialogPortal({
  container,
  onRequestClose,
  labelledBy,
  describedBy,
  initialFocus,
  layout,
  size,
  className,
  children,
}: Omit<DialogProps, 'open'> & {
  container: HTMLElement;
  layout: 'centered' | 'sheet';
  size: 'md' | 'lg';
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const initialFocusRef = useRef(initialFocus);
  useEffect(() => {
    initialFocusRef.current = initialFocus;
  });

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) {
      return;
    }
    if (!dialog.open) {
      dialog.showModal();
      const focus = initialFocusRef.current;
      const target = typeof focus === 'function' ? focus() : focus?.current;
      target?.focus();
    }
    return () => {
      if (dialog.open) {
        dialog.close();
      }
    };
  }, []);

  return createPortal(
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      // Esc gọi `cancel`: chặn đóng mặc định để trạng thái do React giữ.
      onCancel={(event) => {
        event.preventDefault();
        onRequestClose();
      }}
      // Bắt Esc trực tiếp trên dialog (bubble phase) — không kiểm tra `defaultPrevented` vì
      // DismissableLayer của Radix menu đang chạy hoạt ảnh đóng gắn listener capture trên document
      // và gọi preventDefault() dù hộp thoại đã mở trên top-layer. Widget con như Combobox đã gọi
      // stopPropagation() nên sẽ không lan tới đây.
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          onRequestClose();
        }
      }}
      // Bấm vào nền mờ (chính thẻ dialog) thì xin đóng.
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onRequestClose();
        }
      }}
      className={cn(
        'glass-overlay glass-pop m-auto overscroll-contain rounded-sheet p-0 text-text backdrop:bg-overlay',
        layout === 'sheet'
          ? cn(
              // Tấm đáy: chỉ cao bằng nội dung, đệm đáy safe-area cho mọi sheet trên iOS/Android.
              'glass-sheet mx-0 mt-auto mb-0 max-h-[calc(100dvh-2rem)] w-full max-w-full rounded-b-none pb-[env(safe-area-inset-bottom)]',
              'sm:m-auto sm:max-h-[calc(100dvh-4rem)] sm:w-[calc(100%-2rem)] sm:rounded-sheet sm:pb-0',
              size === 'lg' ? 'sm:max-w-[720px]' : 'sm:max-w-[560px]',
            )
          : 'max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto',
        className,
      )}
    >
      {children}
    </dialog>,
    container,
  );
}

/**
 * Khung hộp thoại dùng chung: thẻ `dialog` gốc với `showModal()` nên có sẵn khoá focus, nền mờ
 * và trả focus về nút đã mở khi đóng. Chỉ portal ra `body` khi `open` là true để không tạo hàng
 * trăm thẻ `<dialog>` ẩn trên trang danh sách hoặc trình soạn bộ từ lớn.
 */
export function Dialog({
  open,
  onRequestClose,
  labelledBy,
  describedBy,
  initialFocus,
  layout = 'centered',
  size = 'md',
  className,
  children,
}: DialogProps) {
  const container = useSyncExternalStore(
    subscribeNothing,
    () => document.body,
    () => null,
  );

  if (!open || !container) {
    return null;
  }

  return (
    <DialogPortal
      container={container}
      onRequestClose={onRequestClose}
      labelledBy={labelledBy}
      describedBy={describedBy}
      initialFocus={initialFocus}
      layout={layout}
      size={size}
      className={className}
    >
      {children}
    </DialogPortal>
  );
}
