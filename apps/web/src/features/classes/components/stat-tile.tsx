import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

/** Ô số liệu có icon trong khung kính, dùng chung cho hồ sơ học sinh và kết quả bài giao. */
export function StatTile({
  label,
  value,
  note,
  tone,
  icon: Icon,
  iconBg,
}: {
  label: string;
  value: string;
  note?: string;
  tone?: string;
  icon?: LucideIcon;
  iconBg?: string;
}) {
  return (
    <div className="glass-surface flex flex-col gap-1.5 rounded-xl border border-border p-3.5">
      <div className="flex items-center justify-between gap-2">
        <dt className="text-small font-medium text-text-muted">{label}</dt>
        {Icon ? (
          <span aria-hidden className={cn('shrink-0 rounded-md p-1', iconBg)}>
            <Icon className={cn('size-4', tone)} />
          </span>
        ) : null}
      </div>
      <dd className={cn('text-h2 font-bold tabular-nums', tone)}>{value}</dd>
      {note ? <dd className="text-small text-text-muted">{note}</dd> : null}
    </div>
  );
}
