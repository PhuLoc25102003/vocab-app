import type { ReactNode } from 'react';

interface EmptyStateProps {
  title: string;
  description?: string;
  /** Hành động chính để người dùng bắt đầu. */
  action?: ReactNode;
  /** `h1` khi khối này thay cho cả trang, không có tiêu đề nào khác. */
  headingTag?: 'h1' | 'h2';
}

/** Nằm trong khung có `data-panel` (như `ListPanel`) thì bỏ viền và nền để không lồng thẻ trong thẻ. */
export function EmptyState({
  title,
  description,
  action,
  headingTag: HeadingTag = 'h2',
}: EmptyStateProps) {
  return (
    <div className="glass-surface flex w-full flex-col items-start gap-3 rounded-2xl border border-border p-6 in-data-panel:rounded-none in-data-panel:border-0 in-data-panel:bg-transparent in-data-panel:px-0 in-data-panel:shadow-none sm:p-8">
      <HeadingTag className="text-h2 in-data-panel:text-h3">{title}</HeadingTag>
      {description ? <p className="max-w-[65ch] text-text-muted">{description}</p> : null}
      {action}
    </div>
  );
}
