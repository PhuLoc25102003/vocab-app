import { cva, type VariantProps } from 'class-variance-authority';
import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

const cardVariants = cva('rounded-xl border border-border', {
  variants: {
    variant: {
      glass: 'glass-surface',
      flat: 'bg-surface',
      solid: 'bg-surface-solid',
    },
    padding: {
      none: '',
      sm: 'p-3.5 sm:p-4',
      md: 'p-4 sm:p-5',
      lg: 'p-5 sm:p-6',
    },
  },
  defaultVariants: { variant: 'glass', padding: 'md' },
});

export interface CardProps
  extends HTMLAttributes<HTMLDivElement>, VariantProps<typeof cardVariants> {}

/**
 * Khung thẻ chuẩn toàn ứng dụng: mặc định kính `.glass-surface` bo `rounded-xl`, không gắn thêm
 * `shadow-*` đè viền khúc xạ.
 */
export function Card({ className, variant, padding, ...props }: CardProps) {
  return <div className={cn(cardVariants({ variant, padding }), className)} {...props} />;
}
