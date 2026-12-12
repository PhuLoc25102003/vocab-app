import { cva, type VariantProps } from 'class-variance-authority';
import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1 font-medium whitespace-nowrap tabular-nums',
  {
    variants: {
      tone: {
        neutral: 'border border-border bg-bg text-text-muted',
        primary: 'bg-primary-soft text-primary',
        success: 'bg-success-soft text-success',
        warning: 'bg-warning-soft text-warning',
        danger: 'bg-danger-soft text-danger',
        highlight: 'bg-highlight text-highlight-fg',
      },
      shape: {
        pill: 'rounded-full px-2.5 py-0.5 text-tiny',
        tag: 'rounded-sm px-2 py-0.5 text-tiny',
      },
    },
    defaultVariants: { tone: 'neutral', shape: 'pill' },
  },
);

export interface BadgeProps
  extends HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

export function Badge({ className, tone, shape, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ tone, shape }), className)} {...props} />;
}
