'use client';

import {
  createContext,
  useContext,
  useLayoutEffect,
  useRef,
  type ReactNode,
  type RefObject,
} from 'react';
import { cn } from '@/lib/utils';

const LIQUID_EASING = 'cubic-bezier(0.22, 1.2, 0.36, 1)';
const LIQUID_DURATION_MS = 420;

const TabRectContext = createContext<RefObject<DOMRect | null> | null>(null);

/**
 * Bọc một nhóm tab. Mỗi nhóm giữ toạ độ bong bóng trước đó trong ref riêng để bong bóng chỉ trượt
 * trong phạm vi nhóm (không bay sang nhóm tab khác trên cùng trang).
 */
export function GlassTabGroup({ children }: { children: ReactNode }) {
  const prevRectRef = useRef<DOMRect | null>(null);
  return <TabRectContext.Provider value={prevRectRef}>{children}</TabRectContext.Provider>;
}

/**
 * Bong bóng kính dưới tab đang chọn, chỉ render ở tab đó. Khi đổi tab, dùng FLIP + Web Animations
 * API (`transform` chạy trên GPU, 0 KB thư viện ngoài, không re-render React từng khung hình) để
 * trượt và co giãn theo lò xo giọt nước `--ease-liquid`.
 */
export function GlassTabIndicator({
  tone = 'clear',
  radius = 9999,
  className,
}: {
  /** `clear`: kính trong, chữ tab dùng `text-primary`. `tint`: kính nhuộm, chữ `primary-fg`. */
  tone?: 'clear' | 'tint';
  /** Bo góc theo px, khớp bo góc của tab. Mặc định dạng viên thuốc. */
  radius?: number;
  className?: string;
}) {
  const prevRectRef = useContext(TabRectContext);
  const spanRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const el = spanRef.current;
    if (!el || !prevRectRef) return;

    const prev = prevRectRef.current;
    const curr = el.getBoundingClientRect();

    if (
      prev &&
      curr.width > 0 &&
      curr.height > 0 &&
      typeof el.animate === 'function' &&
      !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      const dx = prev.left - curr.left;
      const dy = prev.top - curr.top;
      const sx = prev.width / curr.width;
      const sy = prev.height / curr.height;
      if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5 || Math.abs(sx - 1) > 0.01) {
        el.animate(
          [
            { transform: `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy})` },
            { transform: 'translate3d(0, 0, 0) scale(1, 1)' },
          ],
          { duration: LIQUID_DURATION_MS, easing: LIQUID_EASING },
        );
      }
    }

    return () => {
      prevRectRef.current = el.getBoundingClientRect();
    };
  }, [prevRectRef]);

  return (
    <span
      ref={spanRef}
      aria-hidden
      data-tab-indicator=""
      style={{ borderRadius: radius }}
      className={cn(
        'pointer-events-none absolute inset-0 -z-10 origin-top-left',
        tone === 'tint' ? 'glass-button-tint' : 'glass-button',
        className,
      )}
    />
  );
}
