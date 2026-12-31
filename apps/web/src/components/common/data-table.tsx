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
 * Từ 1024 px là lưới cột của bảng. Hẹp hơn thì mỗi dòng chia 12 phần bằng nhau và từng ô chọn số
 * phần bằng `phoneCell`, nên mọi dòng thẳng cột với nhau và đọc hết mà không phải vuốt ngang.
 */
export const TABLE_ROW_CLASS =
  'grid grid-cols-12 items-center gap-x-2 gap-y-2 lg:grid-cols-(--table-cols) lg:gap-x-4';

/** Tên ở ô đầu: màn hẹp xuống tối đa hai dòng, trong bảng thì một dòng. */
export const ROW_TITLE_CLASS = 'line-clamp-2 wrap-anywhere lg:line-clamp-1';

/** Viết sẵn tên lớp để Tailwind sinh CSS. */
const PHONE_SPAN = {
  2: 'max-lg:col-span-2',
  3: 'max-lg:col-span-3',
  4: 'max-lg:col-span-4',
  5: 'max-lg:col-span-5',
  6: 'max-lg:col-span-6',
  7: 'max-lg:col-span-7',
  8: 'max-lg:col-span-8',
  10: 'max-lg:col-span-10',
  12: 'max-lg:col-span-full',
} as const;

/** Vị trí của ô ở màn hẹp, từ 1024 px không có tác dụng. */
export interface PhoneCell {
  /** Số phần trên 12. Tổng các ô của một hàng là 12. */
  span?: keyof typeof PHONE_SPAN;
  /** Bám mép phải, dùng cho ô cuối của một hàng. */
  end?: boolean;
  /** Ô thao tác: lên góc trên bên phải, ngang hàng với tên. */
  top?: boolean;
  /** Xếp sau các ô khác khi thứ tự cột của bảng không hợp với màn hẹp. */
  last?: boolean;
}

export const phoneCell = ({ span = 12, end, top, last }: PhoneCell = {}) =>
  cn(
    PHONE_SPAN[span],
    end && 'max-lg:justify-self-end max-lg:text-right',
    // Hai phần ở 360 px hẹp hơn 44 px nên cần bề rộng tối thiểu cho vùng bấm.
    top && 'max-lg:col-end-13 max-lg:row-start-1 max-lg:min-w-11',
    last && 'max-lg:order-1',
  );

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
  /** Căn lề từ 1024 px. Màn hẹp căn theo `phone`. */
  align?: 'left' | 'center' | 'right';
  /** Chỗ của ô ở màn hẹp, mặc định chiếm trọn một hàng. */
  phone?: PhoneCell;
  className?: string;
  children: ReactNode;
}

/** Ô dữ liệu trong hàng bảng */
export function DataTableCell({
  label,
  align = 'left',
  phone,
  className,
  children,
}: DataTableCellProps) {
  return (
    <div
      data-label={label}
      className={cn(
        'min-w-0 max-w-full',
        phoneCell(phone),
        label &&
          'max-lg:before:mr-1.5 max-lg:before:font-normal max-lg:before:whitespace-nowrap max-lg:before:text-text-muted max-lg:before:content-[attr(data-label)]',
        align === 'center' && 'lg:text-center',
        align === 'right' && 'flex lg:justify-end lg:text-right',
        align === 'right' && label && 'max-lg:flex-col max-lg:before:text-tiny',
        className,
      )}
    >
      {children}
    </div>
  );
}
