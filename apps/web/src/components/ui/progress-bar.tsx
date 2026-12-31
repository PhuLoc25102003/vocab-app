import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const trackVariants = cva('w-full overflow-hidden rounded-full', {
  variants: {
    size: {
      xs: 'h-1',
      sm: 'h-1.5',
      md: 'h-2',
      lg: 'h-2.5',
    },
    track: {
      border: 'bg-border',
      soft: 'bg-primary-soft',
    },
  },
  defaultVariants: { size: 'md', track: 'border' },
});

const barToneClasses = {
  primary: 'bg-primary',
  success: 'bg-success-mark',
  warning: 'bg-warning',
  danger: 'bg-danger-mark',
} as const;

export interface ProgressBarProps extends VariantProps<typeof trackVariants> {
  value: number;
  max?: number;
  tone?: keyof typeof barToneClasses;
  label?: string;
  role?: 'progressbar' | 'meter';
  className?: string;
}

/**
 * Thanh tiến độ chạy trên GPU (`transform: scaleX`) để không kích hoạt layout reflow khi cập nhật.
 */
export function ProgressBar({
  value,
  max = 100,
  tone = 'primary',
  size,
  track,
  label,
  role = 'progressbar',
  className,
}: ProgressBarProps) {
  const safeMax = max > 0 ? max : 1;
  const ratio = Math.min(1, Math.max(0, value / safeMax));
  const ariaProps = label
    ? {
        role,
        'aria-label': label,
        'aria-valuemin': 0,
        'aria-valuemax': max,
        'aria-valuenow': value,
      }
    : { 'aria-hidden': true as const };

  return (
    <div {...ariaProps} className={cn(trackVariants({ size, track }), className)}>
      <div
        className={cn(
          'h-full w-full origin-left rounded-full transition-transform duration-base ease-standard',
          barToneClasses[tone],
        )}
        style={{ transform: `scaleX(${ratio})` }}
      />
    </div>
  );
}
