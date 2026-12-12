/** Link dành cho giáo viên: sau khi đăng nhập mở sẵn hộp xác nhận bật tài khoản giáo viên. */
export const TEACHER_PATH = '/classes?teacher=1';

export function isTeacherPath(next: string | null): boolean {
  return next === TEACHER_PATH;
}
