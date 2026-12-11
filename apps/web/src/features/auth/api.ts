import {
  accountResponseSchema,
  authSessionSchema,
  updateAccountResponseSchema,
  type Account,
  type AuthSession,
  type AuthUser,
  type ChangePasswordInput,
  type ForgotPasswordInput,
  type GoogleLoginInput,
  type LoginInput,
  type RegisterInput,
  type ResetPasswordInput,
} from '@vocab/shared';
import { takeEarlyRefresh } from '@/lib/early-refresh';
import { http, readResponse } from '@/lib/http';

export async function registerAccount(input: RegisterInput): Promise<void> {
  await http('/auth/register', { method: 'POST', body: JSON.stringify(input), skipAuth: true });
}

export async function login(input: LoginInput): Promise<AuthSession> {
  const { data } = await http<{ data: AuthSession }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(input),
    skipAuth: true,
  });
  return data;
}

export async function loginWithGoogle(input: GoogleLoginInput): Promise<AuthSession> {
  const { data } = await http<{ data: AuthSession }>('/auth/google', {
    method: 'POST',
    body: JSON.stringify(input),
    skipAuth: true,
  });
  return data;
}

export async function refresh(): Promise<AuthSession> {
  // Lần đầu mở trang, script ở <head> đã gửi sẵn request này. Lỗi mạng thì gửi lại như thường.
  const early = await takeEarlyRefresh()?.catch(() => null);
  const { data } = early
    ? await readResponse<{ data: AuthSession }>(early)
    : await http<{ data: AuthSession }>('/auth/refresh', { method: 'POST', skipAuth: true });
  return data;
}

export function logout(): Promise<void> {
  return http('/auth/logout', { method: 'POST' });
}

export function logoutAll(): Promise<void> {
  return http('/auth/logout-all', { method: 'POST' });
}

export async function getAccount(): Promise<Account> {
  return accountResponseSchema.parse(await http('/users/me')).data.user;
}

async function updateAccount(input: object) {
  const body = await http('/users/me', { method: 'PATCH', body: JSON.stringify(input) });
  return updateAccountResponseSchema.parse(body).data;
}

/** Học sinh tự bật tài khoản giáo viên; giáo viên, ADMIN giữ nguyên vai trò. */
export async function becomeTeacher(): Promise<AuthUser> {
  const body = await http('/users/me/teacher', { method: 'POST' });
  return updateAccountResponseSchema.parse(body).data.user;
}

export async function changeDisplayName(displayName: string): Promise<{ user: AuthUser }> {
  const { user } = await updateAccount({ displayName });
  return { user };
}

/** Lớp đang học để gợi ý bộ từ, `null` là bỏ chọn. */
export async function changeGrade(grade: number | null): Promise<void> {
  await updateAccount({ grade });
}

/** `null` gỡ ảnh tự tải, quay về ảnh Google nếu có. */
export async function changeAvatar(avatarUrl: string | null): Promise<{ user: AuthUser }> {
  const { user } = await updateAccount({ avatarUrl });
  return { user };
}

export async function changePassword(input: ChangePasswordInput): Promise<AuthSession> {
  return authSessionSchema.parse(await updateAccount(input));
}

export function deleteAccount(password?: string): Promise<void> {
  return http('/users/me', { method: 'DELETE', body: JSON.stringify({ password }) });
}

/** Trả thông báo của server, giống nhau dù email có tài khoản hay không. */
export async function requestPasswordReset(input: ForgotPasswordInput): Promise<string> {
  const { data } = await http<{ data: { message: string } }>('/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify(input),
    skipAuth: true,
  });
  return data.message;
}

export async function resetPassword(input: ResetPasswordInput): Promise<void> {
  await http('/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify(input),
    skipAuth: true,
  });
}
