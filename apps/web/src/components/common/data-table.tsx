'use client';

import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@/lib/utils';

export interface DataTableColumnDef {
  key?: string;
  label: ReactNode;
  align?: 'left' | 'center' | 'right';
  className?: string;
}

/** Bố cục cột của một bảng, dùng cùng `TABLE_ROW_CLASS` cho dòng không phải `DataTableRow`. */
export const tableCols = (columns: string) => ({ '--table-cols': columns }) as CSSProperties;

/**
 * Từ 1024 px là lưới cột. Hẹp hơn thì ô đầu chiếm trọn một hàng, các ô sau nối tiếp bên dưới,
 * nên đọc hết một dòng mà không phải vuốt ngang.
 */
export const TABLE_ROW_CLASS =
  'flex flex-wrap items-center gap-x-4 gap-y-2 max-lg:*:first:basis-full lg:grid lg:grid-cols-(--table-cols)';

export interface DataTableContainerProps {
  /** Bề rộng tối thiểu (px) của các cột, chỉ tính từ 1024 px. */
  minWidth?: number;
  className?: string;
  children: ReactNode;
}

/**
 * Khung bọc bảng. Trang là thứ duy nhất cuộn dọc: từ 1280 px khung không tạo vùng cuộn để tiêu đề
 * cột ghim được theo trang, 1024–1279 px cho cuộn ngang phòng khi cột không vừa.
 */
export function DataTableContainer({
  minWidth = 700,
  className,
  children,
}: DataTableContainerProps) {
  return (
    <div data-table="" className="lg:max-xl:overflow-x-auto">
      <div
        style={{ '--table-min': `${minWidth}px` } as CSSProperties}
        className={cn('flex flex-col lg:min-w-(--table-min)', className)}
      >
        {children}
      </div>
    </div>
  );
}

export interface DataTableHeaderProps {
  columns?: DataTableColumnDef[];
  gridTemplateColumns?: string;
  className?: string;
  children?: ReactNode;
}

/** Dòng tiêu đề cột, ghim dưới thanh trên khi cuộn trang. Màn hẹp ẩn đi vì dòng không còn là cột. */
export function DataTableHeader({
  columns,
  gridTemplateColumns,
  className,
  children,
}: DataTableHeaderProps) {
  return (
    <div
      style={gridTemplateColumns ? tableCols(gridTemplateColumns) : undefined}
      className={cn(
        'sticky top-0 z-10 hidden items-center gap-4 border-b border-border bg-surface-solid px-3 py-2.5 text-tiny font-semibold text-text-muted select-none lg:grid lg:grid-cols-(--table-cols) xl:top-16',
        className,
      )}
    >
      {columns
        ? columns.map((col, index) => (
            <div
              key={col.key ?? index}
              className={cn(
                'whitespace-nowrap',
                col.align === 'center' && 'text-center',
                col.align === 'right' && 'text-right',
                col.align !== 'center' && col.align !== 'right' && 'text-left',
                col.className,
              )}
            >
              {col.label}
            </div>
          ))
        : children}
    </div>
  );
}

export interface DataTableRowProps {
  as?: 'li' | 'div';
  gridTemplateColumns?: string;
  className?: string;
  children: ReactNode;
  onClick?: () => void;
}

/** Dòng dữ liệu chuẩn trong bảng */
export function DataTableRow({
  as: Component = 'li',
  gridTemplateColumns,
  className,
  children,
  onClick,
}: DataTableRowProps) {
  return (
    <Component
      style={gridTemplateColumns ? tableCols(gridTemplateColumns) : undefined}
      onClick={onClick}
      className={cn(
        TABLE_ROW_CLASS,
        'border-b border-border py-3 transition-colors duration-fast last:border-b-0 hover:bg-primary-soft/50 lg:px-3',
        className,
      )}
    >
      {children}
    </Component>
  );
}

export interface DataTableCellProps {
  /** Tên cột, chỉ hiện ở màn hẹp khi giá trị đứng một mình không rõ nghĩa, ví dụ "Trễ 3". */
  label?: string;
  align?: 'left' | 'center' | 'right';
  className?: string;
  children: ReactNode;
}

/** Ô dữ liệu trong hàng bảng */
export function DataTableCell({ label, align = 'left', className, children }: DataTableCellProps) {
  return (
    <div
      data-label={label}
      className={cn(
        'min-w-0',
        label &&
          'max-lg:before:mr-1.5 max-lg:before:font-normal max-lg:before:text-text-muted max-lg:before:content-[attr(data-label)]',
        align === 'center' && 'text-center',
        align === 'right' && 'flex justify-end text-right',
        align !== 'center' && align !== 'right' && 'text-left',
        className,
      )}
    >
      {children}
    </div>
  );
}
