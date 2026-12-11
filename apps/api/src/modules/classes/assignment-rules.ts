import type { AssignmentStatus, ProgressStatus } from '@vocab/shared';

/**
 * Quy tắc chung cho mọi số liệu bài giao (issue #496): học sinh phải làm bài không hạn, bài có
 * hạn từ lúc em vào lớp trở đi, và bài em đã nộp dù hết hạn trước khi vào lớp. Bài hết hạn trước
 * khi em vào lớp mà em không nộp thì không tính, kể cả bỏ lỡ.
 */
export function mustDo(joinedAt: Date, dueAt: Date | null, submitted: boolean): boolean {
  return submitted || !dueAt || joinedAt <= dueAt;
}

/** Trạng thái cũ (`status`) suy ra từ trạng thái bài nộp, để mọi màn hình nói cùng một điều. */
export function legacyStatus(progress: ProgressStatus): AssignmentStatus {
  if (progress === 'submitted' || progress === 'late') return 'done';
  if (progress === 'missed') return 'overdue';
  return 'pending';
}
