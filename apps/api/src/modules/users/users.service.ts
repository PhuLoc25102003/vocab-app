import { PublicSetCache } from '../sets/public-set-cache';
import { HttpStatus, Injectable } from '@nestjs/common';
import { ERROR_CODES, type DeleteAccountInput, type UpdateAccountInput } from '@vocab/shared';
import { unauthorizedError } from '../../common/auth/access-token.service';
import { ok } from '../../common/base/pagination';
import { AppError } from '../../common/errors/app-error';
import { AuthSessionService, type SessionClient } from '../auth/auth-session.service';
import { PasswordService } from '../auth/password.service';
import { UploadsService } from '../uploads/uploads.service';
import { toAuthUser, UsersRepository, type UserCredentials } from './users.repository';
import { UsageService } from '../usage/usage.service';

@Injectable()
export class UsersService {
  constructor(
    private readonly users: UsersRepository,
    private readonly passwords: PasswordService,
    private readonly sessions: AuthSessionService,
    private readonly setCache: PublicSetCache,
    private readonly uploads: UploadsService,
    private readonly usage: UsageService,
  ) {}

  async getMe(userId: string) {
    const account = await this.requireAccount(userId);
    return ok({
      user: {
        ...toAuthUser(account),
        hasPassword: account.passwordHash !== null,
        hasCustomAvatar: account.avatarUrl !== null,
        grade: account.grade,
      },
    });
  }

  async updateMe(
    userId: string,
    { displayName, avatarUrl, grade, currentPassword, newPassword }: UpdateAccountInput,
    client: SessionClient,
  ) {
    this.uploads.assertAvatar(userId, avatarUrl);
    const change = { displayName, avatarUrl, grade };
    if (!newPassword) {
      // Schema bảo đảm có `displayName`, `avatarUrl` hoặc `grade` khi không đổi mật khẩu.
      const account = await this.users.updateProfile(userId, change);
      // Bộ từ công khai trong cache còn giữ tên hoặc ảnh đại diện cũ.
      if (displayName || avatarUrl !== undefined) await this.setCache.invalidateOwner(userId);
      return { body: ok({ user: toAuthUser(account) }), session: null };
    }

    const current = await this.requireAccount(userId);
    await this.assertPassword(current, currentPassword);
    const passwordHash = await this.passwords.hash(newPassword);
    const account = await this.users.changePassword(userId, passwordHash, change);
    if (displayName || avatarUrl !== undefined) await this.setCache.invalidateOwner(userId);
    // Mọi phiên cũ đã kết thúc, thiết bị đang dùng nhận phiên mới để không bị đăng xuất.
    const session = await this.sessions.start(account, client);
    return {
      body: ok({ user: toAuthUser(account), accessToken: session.accessToken }),
      session,
    };
  }

  /**
   * Học sinh tự bật tài khoản giáo viên, không cần ADMIN duyệt. Giáo viên, ADMIN giữ nguyên. Đang ở
   * trong lớp của người khác thì không được, để học sinh của lớp không bấm nhầm mà đổi vai trò.
   */
  async becomeTeacher(userId: string) {
    const { account, promoted } = await this.users.promoteToTeacher(userId);
    if (!account) throw unauthorizedError();
    if (account.role === 'STUDENT') {
      throw new AppError(
        ERROR_CODES.STUDENT_IN_CLASS,
        'Bạn đang là học sinh của một lớp. Hãy rời lớp trước khi bật tài khoản giáo viên',
        HttpStatus.CONFLICT,
      );
    }
    if (promoted) await this.usage.record(userId, 'BECOME_TEACHER');
    return ok({ user: toAuthUser(account) });
  }

  async deleteMe(userId: string, { password }: DeleteAccountInput): Promise<void> {
    const account = await this.requireAccount(userId);
    // Tài khoản chỉ đăng nhập bằng Google không có mật khẩu để xác nhận.
    if (account.passwordHash) {
      await this.assertPassword(account, password);
    }
    await this.users.delete(userId);
    await this.setCache.invalidateOwner(userId);
  }

  private async requireAccount(userId: string): Promise<UserCredentials> {
    const account = await this.users.findCredentialsById(userId);
    if (!account) {
      throw unauthorizedError();
    }
    return account;
  }

  private async assertPassword(account: UserCredentials, password = ''): Promise<void> {
    if (!(await this.passwords.verify(account.passwordHash, password))) {
      throw new AppError(
        ERROR_CODES.WRONG_PASSWORD,
        'Mật khẩu hiện tại không đúng',
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }
  }
}
