'use client';

import { MoreVertical } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Menu, MenuContent, MenuTrigger } from '@/components/ui/menu';
import { cn } from '@/lib/utils';
import { useTranslation } from 'react-i18next';

interface PageHeaderProps {
  title: string;
  description?: string;
  /** Việc chính của trang, luôn hiện; nhiều nút thì bọc trong fragment. Trên điện thoại `actions` bị gom vào menu nên đừng để ở đó. */
  primaryAction?: ReactNode;
  /** Các nút hành động khác của trang, tối đa một nút primary. */
  actions?: ReactNode;
  className?: string;
  headingTag?: 'h1' | 'h2';
  headingId?: string;
}

export function PageHeader({
  title,
  description,
  primaryAction,
  actions,
  className,
  headingTag = 'h1',
  headingId,
}: PageHeaderProps) {
  const { t } = useTranslation('common');
  const [menuOpen, setMenuOpen] = useState(false);
  const HeadingTag = headingTag;

  return (
    <header
      className={cn(
        'glass-surface flex min-h-[60px] sm:min-h-[64px] items-center justify-between gap-3 rounded-xl border border-border px-4 py-2.5 sm:px-5 sm:py-3 transition-colors duration-fast',
        // Điện thoại: nút xuống dòng riêng, không ép tiêu đề và mô tả thành cột hẹp.
        primaryAction && 'max-sm:flex-wrap max-sm:py-4',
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
      {primaryAction ? (
        <div className="flex flex-wrap gap-2 max-sm:w-full max-sm:*:grow sm:shrink-0">
          {primaryAction}
        </div>
      ) : null}
      {actions ? (
        <div className="flex items-center gap-2 shrink-0">
          {/* Desktop inline actions */}
          <div className="hidden sm:flex sm:items-center sm:gap-2">{actions}</div>

          {/* Mobile 3-dots button & dropdown menu */}
          <div className="sm:hidden">
            <Menu open={menuOpen} onOpenChange={setMenuOpen}>
              <MenuTrigger asChild>
                <Button
                  type="button"
                  variant="secondary"
                  size="icon"
                  className="size-11 rounded-md border-border-strong/70 bg-surface/90 text-text hover:bg-primary-soft hover:text-primary"
                  aria-label={t('actions.pageActions')}
                >
                  <MoreVertical aria-hidden className="size-4" />
                </Button>
              </MenuTrigger>
              <MenuContent
                align="end"
                className="flex min-w-48 flex-col gap-1.5 p-2 [&_a]:flex [&_a]:w-full [&_a]:items-center [&_a]:justify-start [&_button]:flex [&_button]:w-full [&_button]:items-center [&_button]:justify-start"
              >
                <div onClick={() => setMenuOpen(false)} className="flex flex-col gap-1.5 w-full">
                  {actions}
                </div>
              </MenuContent>
            </Menu>
          </div>
        </div>
      ) : null}
    </header>
  );
}
