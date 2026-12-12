import { Injectable } from '@nestjs/common';
import type { AuthUser, RegisterInput, Role } from '@vocab/shared';
import { BaseRepository } from '../../common/base/base.repository';
import { Prisma } from '../../generated/prisma/client';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';

const UNIQUE_VIOLATION = 'P2002';

const ACCOUNT_SELECT = {
  id: true,
  email: true,
  displayName: true,
  role: true,
  avatarUrl: true,
  googleAvatarUrl: true,
  tokenVersion: true,
  lockedAt: true,
  grade: true,
} as const;

type NewUser = Pick<RegisterInput, 'email' | 'displayName'> & { passwordHash: string };
type NewGoogleUser = Pick<RegisterInput, 'email' | 'displayName'> & {
  googleId: string;
  googleAvatarUrl: string | null;
};
/** Ảnh trong hàng `User`: `avatarUrl` là ảnh tự tải, khác `AuthUser.avatarUrl` (ảnh đang hiện). */
export interface AvatarColumns {
  avatarUrl: string | null;
  googleAvatarUrl: string | null;
}
export type Account = Omit<AuthUser, 'avatarUrl'> &
  AvatarColumns & { tokenVersion: number; lockedAt: Date | null; grade: number | null };
export type UserCredentials = Account & { passwordHash: string | null };
export interface ProfileChange {
  displayName?: string;
  avatarUrl?: string | null;
  grade?: number | null;
}

/** Ảnh tự tải được ưu tiên, không có thì dùng ảnh Google. */
export function toAuthUser({
  id,
  email,
  displayName,
  role,
  avatarUrl,
  googleAvatarUrl,
}: Omit<AuthUser, 'avatarUrl'> & AvatarColumns): AuthUser {
  return { id, email, displayName, role, avatarUrl: avatarUrl ?? googleAvatarUrl };
}

@Injectable()
export class UsersRepository extends BaseRepository {
  constructor(prisma: PrismaService) {
    super(prisma);
  }

  /** Trả `false` nếu email đã tồn tại. */
  async createIfEmailFree(data: NewUser): Promise<boolean> {
    return (await this.createUnlessTaken(data)) !== null;
  }

  /** Trả `null` nếu email hoặc Google ID đã được dùng. */
  createGoogleUserIfFree(data: NewGoogleUser): Promise<Account | null> {
    return this.createUnlessTaken(data);
  }

  findByGoogleId(googleId: string): Promise<Account | null> {
    return this.prisma.user.findFirst({
      where: { googleId, deletedAt: null },
      select: ACCOUNT_SELECT,
    });
  }

  /**
   * Gắn Google vào tài khoản cùng email. Đăng ký bằng mật khẩu chưa xác minh email, nên
   * mật khẩu và các phiên cũ có thể thuộc người khác và phải hết hiệu lực.
   */
  linkGoogleByEmail(
    email: string,
    googleId: string,
    googleAvatarUrl: string | null,
  ): Promise<Account | null> {
    return this.prisma.$transaction(async (tx) => {
      const { count } = await tx.user.updateMany({
        where: { email, googleId: null, deletedAt: null },
        data: { googleId, googleAvatarUrl, passwordHash: null, tokenVersion: { increment: 1 } },
      });
      if (count === 0) {
        return null;
      }
      const account = await tx.user.findUniqueOrThrow({
        where: { email },
        select: ACCOUNT_SELECT,
      });
      await tx.refreshSession.deleteMany({ where: { userId: account.id } });
      return account;
    });
  }

  private async createUnlessTaken(data: NewUser | NewGoogleUser): Promise<Account | null> {
    try {
      return await this.prisma.user.create({ data, select: ACCOUNT_SELECT });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === UNIQUE_VIOLATION
      ) {
        return null;
      }
      throw error;
    }
  }

  findCredentialsByEmail(email: string): Promise<UserCredentials | null> {
    return this.prisma.user.findFirst({
      where: { email, deletedAt: null },
      select: { ...ACCOUNT_SELECT, passwordHash: true },
    });
  }

  findCredentialsById(id: string): Promise<UserCredentials | null> {
    return this.prisma.user.findFirst({
      where: { id, deletedAt: null },
      select: { ...ACCOUNT_SELECT, passwordHash: true },
    });
  }

  /** Ảnh Google đổi thì lưu ảnh mới, ảnh tự tải giữ nguyên. */
  async setGoogleAvatar(account: Account, googleAvatarUrl: string | null): Promise<Account> {
    if (account.googleAvatarUrl === googleAvatarUrl) return account;
    await this.prisma.user.update({
      where: { id: account.id },
      data: { googleAvatarUrl },
      select: { id: true },
    });
    return { ...account, googleAvatarUrl };
  }

  updateProfile(id: string, change: ProfileChange): Promise<Account> {
    return this.prisma.user.update({
      where: { id },
      data: change,
      select: ACCOUNT_SELECT,
    });
  }

  /** Đổi mật khẩu và kết thúc mọi phiên cũ trong cùng một transaction. */
  async changePassword(
    id: string,
    passwordHash: string,
    change: ProfileChange = {},
  ): Promise<Account> {
    const [, account] = await this.prisma.$transaction([
      this.prisma.refreshSession.deleteMany({ where: { userId: id } }),
      this.prisma.user.update({
        where: { id },
        data: { ...change, passwordHash, tokenVersion: { increment: 1 } },
        select: ACCOUNT_SELECT,
      }),
    ]);
    return account;
  }

  /** Đổi vai trò theo email, dùng cho lệnh quản trị. Trả `null` nếu không có tài khoản. */
  async setRoleByEmail(email: string, role: Role): Promise<Account | null> {
    const { count } = await this.prisma.user.updateMany({
      where: { email, deletedAt: null },
      data: { role },
    });
    if (count === 0) return null;
    return this.prisma.user.findUnique({ where: { email }, select: ACCOUNT_SELECT });
  }

  /**
   * Học sinh tự bật tài khoản giáo viên. Chỉ đổi `STUDENT` thành `TEACHER`, vai trò khác giữ nguyên.
   * Trả tài khoản sau khi đổi, `null` nếu không có.
   */
  /** Đổi học sinh thành giáo viên; `promoted` là `false` khi người đó vốn không phải học sinh. */
  async promoteToTeacher(id: string): Promise<{ account: Account | null; promoted: boolean }> {
    const { count } = await this.prisma.user.updateMany({
      where: { id, deletedAt: null, role: 'STUDENT', classMembers: { none: {} } },
      data: { role: 'TEACHER' },
    });
    const account = await this.prisma.user.findFirst({
      where: { id, deletedAt: null },
      select: ACCOUNT_SELECT,
    });
    return { account, promoted: count > 0 };
  }

  /** Xoá hẳn. Dữ liệu liên quan bị xoá theo `onDelete: Cascade`. */
  async delete(id: string): Promise<void> {
    await this.prisma.user.delete({ where: { id }, select: { id: true } });
  }
}
