'use client';

import { ChevronDown, MoreHorizontal } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Menu, MenuContent, MenuTrigger } from '@/components/ui/menu';
import { cn } from '@/lib/utils';

/**
 * Ô thao tác cuối dòng: từ 1024 px là cột cuối, hẹp hơn thì nằm góc trên bên phải của dòng để không
 * chiếm thêm một hàng. Dòng chứa nó cần `relative`, ô đầu cần chừa chỗ bằng `ROW_LEAD_CLASS`.
 */
const ROW_ACTION_CLASS = 'flex justify-end max-lg:absolute max-lg:top-3 max-lg:right-0';
export const ROW_LEAD_CLASS = 'max-lg:pr-14';

/** Đợi menu đóng và trả focus về nút ba chấm rồi mới mở hộp thoại. */
export const afterMenuCloses = (open: () => void) => () => setTimeout(open);

/** Mọi thao tác của một dòng gộp trong một nút ba chấm. */
export function RowMenu({
  label,
  busy = false,
  children,
}: {
  label: string;
  busy?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={ROW_ACTION_CLASS}>
      <Menu>
        <MenuTrigger asChild>
          <Button variant="ghost" size="icon" loading={busy} aria-label={label}>
            {busy ? null : <MoreHorizontal aria-hidden className="size-5" />}
          </Button>
        </MenuTrigger>
        <MenuContent>{children}</MenuContent>
      </Menu>
    </div>
  );
}

/**
 * Mũi tên mở dòng con. Vùng bấm phủ cả dòng (dòng cần `relative`), nên bấm đâu trên dòng cũng mở;
 * chữ cần chọn để sao chép như email thì đặt `relative z-1`.
 */
export function RowExpander({
  label,
  expanded,
  onToggle,
}: {
  label: string;
  expanded: boolean;
  onToggle: () => void;
}) {
  return (
    <div className={ROW_ACTION_CLASS}>
      <button
        type="button"
        aria-label={label}
        aria-expanded={expanded}
        onClick={onToggle}
        className="flex size-11 cursor-pointer items-center justify-center rounded-full text-text-muted after:absolute after:inset-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <ChevronDown
          aria-hidden
          className={cn(
            'size-5 transition-transform duration-base ease-standard',
            expanded && 'rotate-180',
          )}
        />
      </button>
    </div>
  );
}
