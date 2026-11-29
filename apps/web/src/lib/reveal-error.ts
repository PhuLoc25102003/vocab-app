import type { FormEvent } from 'react';

/** Ô nhập đang báo lỗi, hoặc thông báo lỗi của nhóm (ảnh, danh sách thẻ, lỗi chung). */
const ERROR_SELECTOR = '[aria-invalid="true"], [role="alert"]';

/**
 * Cuộn tới lỗi đầu tiên trong form và focus vào đó, để người dùng thấy ngay chỗ cần sửa.
 * Kiểm tra form chạy bất đồng bộ nên focus sẵn có của react-hook-form đến sau cú bấm,
 * trình duyệt điện thoại thường không cuộn theo và ô còn bị thanh tiêu đề dính che.
 */
export function revealFirstError(form: HTMLFormElement | null): void {
  if (!form) return;
  // Đợi React vẽ xong `aria-invalid` của lần kiểm tra vừa rồi.
  requestAnimationFrame(() => {
    if (!form.isConnected) return;
    const target = form.querySelector<HTMLElement>(ERROR_SELECTOR);
    if (!target) return;
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    target.scrollIntoView?.({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' });
    if (target.matches('input, textarea, select, [tabindex]')) {
      target.focus({ preventScroll: true });
    }
  });
}

/** Bọc `handleSubmit(...)` của react-hook-form: gửi xong mà còn lỗi thì đưa người dùng tới đó. */
export function withErrorReveal(
  submit: (event: FormEvent<HTMLFormElement>) => Promise<void>,
): (event: FormEvent<HTMLFormElement>) => void {
  return (event) => {
    const form = event.currentTarget;
    void submit(event).finally(() => revealFirstError(form));
  };
}
