import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface RowLinesProps {
  title: ReactNode;
  /** Giá trị chính như điểm hay trạng thái, ở mép phải ngang hàng với tên. */
  value?: ReactNode;
  /** Thông tin phụ dưới tên, dài thì cắt bớt. */
  meta?: ReactNode;
  /** Thông tin phụ phải đọc hết như nghĩa của từ: xuống dòng thay vì cắt. */
  wrapMeta?: boolean;
  /** Thông tin phụ ngắn cần đọc hết như hạn nộp, ở mép phải. */
  metaEnd?: ReactNode;
}

/**
 * Nội dung một dòng danh sách không có cột: hai hàng, mỗi hàng một phần bám mép trái và một phần
 * bám mép phải. Nhờ vậy các dòng thẳng nhau dù chữ dài ngắn, không có mục nào rớt xuống lẻ loi.
 */
export function RowLines({ title, value, meta, wrapMeta = false, metaEnd }: RowLinesProps) {
  return (
    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
      <span className="flex items-center justify-between gap-3">
        <span className="min-w-0 wrap-anywhere">{title}</span>
        {value ? <span className="shrink-0">{value}</span> : null}
      </span>
      {meta || metaEnd ? (
        <span className="flex items-center justify-between gap-3 text-small text-text-muted tabular-nums">
          <span className={cn('min-w-0', wrapMeta ? 'wrap-anywhere' : 'truncate')}>{meta}</span>
          {metaEnd ? <span className="shrink-0">{metaEnd}</span> : null}
        </span>
      ) : null}
    </span>
  );
}
