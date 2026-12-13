import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type StatTileTone = 'primary' | 'success' | 'highlight' | 'neutral' | 'warning' | 'danger';

const TONE_CLASS: Record<StatTileTone, string> = {
  primary: 'bg-primary-soft text-primary',
  success: 'bg-success-soft text-success',
  highlight: 'bg-highlight text-highlight-fg',
  neutral: 'bg-bg text-text-muted',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger',
};

interface StatTileProps {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: LucideIcon;
  tone?: StatTileTone;
  className?: string;
}

/**
 * Thẻ thống kê KPI chuẩn 3 vai trò (Học sinh, Giáo viên, Admin): thứ tự DOM `<dt>` trước `<dd>`
 * cho trình đọc màn hình, dùng `.glass-surface` và hover đổi viền (không đè `shadow-*`).
 */
export function StatTile({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'neutral',
  className,
}: StatTileProps) {
  return (
    <div
      className={cn(
        'glass-surface grid grid-cols-[1fr_auto] content-start items-center gap-x-2 gap-y-1.5 rounded-xl border border-border-strong p-4 transition-colors duration-fast ease-standard hover:border-primary/60 sm:p-5',
        className,
      )}
    >
      <dt className="col-span-2 row-start-2 font-medium text-text">{label}</dt>
      <dd className="col-start-1 row-start-1 text-h2 font-bold tabular-nums text-text">{value}</dd>
      {hint ? <dd className="col-span-2 row-start-3 text-small text-text-muted">{hint}</dd> : null}
      {Icon ? (
        <span
          aria-hidden
          className={cn(
            'col-start-2 row-start-1 flex size-8 items-center justify-center rounded-md',
            TONE_CLASS[tone],
          )}
        >
          <Icon className="size-4" />
        </span>
      ) : null}
    </div>
  );
}
