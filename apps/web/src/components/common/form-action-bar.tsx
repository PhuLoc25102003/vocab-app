import type { ReactNode } from 'react';

/**
 * Nút lưu của form dài, dính ở mép dưới để ở thẻ nào cũng lưu được. Điện thoại: khối nhỏ bên phải,
 * nằm trên thanh điều hướng và tránh nút tròn nổi; bàn phím mở thì ẩn cho rộng chỗ gõ.
 */
export function FormActionBar({ children }: { children: ReactNode }) {
  return (
    <div className="form-action-bar glass-sticky-bar sticky bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-20 flex gap-2 self-end rounded-full p-1.5 md:bottom-4">
      {children}
    </div>
  );
}
