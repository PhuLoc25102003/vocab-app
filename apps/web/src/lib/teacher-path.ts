/** Link dành cho giáo viên: sau khi đăng nhập mở sẵn hộp xác nhận bật tài khoản giáo viên. */
export const TEACHER_PATH = '/classes?teacher=1';

/** Khách bấm lối giáo viên: đăng ký (hoặc đăng nhập) xong là mở hộp bật tài khoản giáo viên. */
export const TEACHER_REGISTER_PATH = `/register?next=${encodeURIComponent(TEACHER_PATH)}`;

export function isTeacherPath(next: string | null): boolean {
  return next === TEACHER_PATH;
}
