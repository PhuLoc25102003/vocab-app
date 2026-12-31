'use client';

import { MoreHorizontal } from 'lucide-react';
import { Children, cloneElement, Fragment, isValidElement, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { afterMenuCloses, Menu, MenuContent, MenuItem, MenuTrigger } from '@/components/ui/menu';
import { cn } from '@/lib/utils';
import { useTranslation } from 'react-i18next';

/** Trải fragment lồng nhau ra danh sách phẳng, bỏ `null` và `false`. */
function flattenActions(node: ReactNode): ReactNode[] {
  return Children.toArray(node).flatMap((child) =>
    isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment
      ? flattenActions(child.props.children)
      : [child],
  );
}

/** Nút của trang khi nằm trong menu: bỏ khối màu và viền kính để trông như một mục menu. */
function asMenuRow(action: ReactNode): ReactNode {
  if (!isValidElement<{ onClick?: () => void; variant?: string; className?: string }>(action)) {
    return action;
  }
  const { onClick } = action.props;
  return cloneElement(action, {
    variant: 'ghost',
    className: 'w-full justify-start data-highlighted:bg-none data-highlighted:shadow-none',
    ...(onClick ? { onClick: afterMenuCloses(onClick) } : {}),
  });
}

/**
 * Nút ở đầu trang. Từ 640 px hiện đủ. Trên điện thoại: một nút thì để thẳng cạnh tiêu đề, từ hai
 * nút trở lên gộp vào nút ba chấm. Mỗi nút phải nhận `variant`, `className` và sự kiện từ ngoài.
 */
export function HeaderActions({ children }: { children: ReactNode }) {
  const { t } = useTranslation('common');
  const actions = flattenActions(children);
  if (actions.length <= 1) return actions;
  return (
    <>
      <div className="hidden items-center gap-2 sm:flex">{actions}</div>
      <div className="sm:hidden">
        <Menu>
          <MenuTrigger asChild>
            <Button variant="secondary" size="icon" aria-label={t('actions.pageActions')}>
              <MoreHorizontal aria-hidden className="size-5" />
            </Button>
          </MenuTrigger>
          <MenuContent>
            {actions.map((action, index) => (
              <MenuItem key={index} asChild>
                {asMenuRow(action)}
              </MenuItem>
            ))}
          </MenuContent>
        </Menu>
      </div>
    </>
  );
}

interface PageHeaderProps {
  title: string;
  description?: string;
  /** Các nút của trang, tối đa một nút primary. Xem `HeaderActions`. */
  actions?: ReactNode;
  className?: string;
  headingTag?: 'h1' | 'h2';
  headingId?: string;
}

export function PageHeader({
  title,
  description,
  actions,
  className,
  headingTag = 'h1',
  headingId,
}: PageHeaderProps) {
  const HeadingTag = headingTag;

  return (
    <header
      className={cn(
        'glass-surface flex min-h-[60px] sm:min-h-[64px] items-center justify-between gap-3 rounded-xl border border-border px-4 py-2.5 sm:px-5 sm:py-3 transition-colors duration-fast',
        className,
      )}
    >
      <div className="flex max-w-[65ch] min-w-0 flex-col gap-0.5">
        <HeadingTag
          id={headingId}
          className="text-h1 font-bold text-text wrap-anywhere tracking-tight"
        >
          {title}
        </HeadingTag>
        {description ? (
          <p className="wrap-anywhere text-small text-text-muted">{description}</p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex shrink-0 items-center gap-2">
          <HeaderActions>{actions}</HeaderActions>
        </div>
      ) : null}
    </header>
  );
}
