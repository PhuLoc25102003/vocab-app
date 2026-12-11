import { HttpStatus, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ERROR_CODES, type AdminUser, type AdminUserQuery, type Role } from '@vocab/shared';
import { ok, paginated } from '../../common/base/pagination';
import { AppError } from '../../common/errors/app-error';
import type { Env } from '../../config/env';
import { PublicSetCache } from '../sets/public-set-cache';
import { AdminUsersRepository } from './admin-users.repository';

function notFound() {
  return new AppError(
    ERROR_CODES.USER_NOT_FOUND,
    'Không tìm thấy người dùng',
    HttpStatus.NOT_FOUND,
  );
}

/** Đọc `SUPER_ADMIN_EMAILS`: tách dấu phẩy, bỏ khoảng trắng, so không phân biệt hoa thường. */
export function parseSuperAdminEmails(value: string): Set<string> {
  return new Set(
    value
      .split(',')
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean),
  );
}

@Injectable()
export class AdminUsersService {
  private readonly superAdmins: Set<string>;

  constructor(
    private readonly users: AdminUsersRepository,
    private readonly setCache: PublicSetCache,
    config: ConfigService<Env, true>,
  ) {
    this.superAdmins = parseSuperAdminEmails(config.get('SUPER_ADMIN_EMAILS', { infer: true }));
  }

  async list(query: AdminUserQuery) {
    const [items, total] = await this.users.findMany(query);
    return paginated(
      items.map((user) => this.mark(user)),
      total,
      query,
    );
  }

  async lock(id: string, adminId: string, reason: string) {
    if (id === adminId) {
      throw new AppError(
        ERROR_CODES.CANNOT_LOCK_SELF,
        'Bạn không thể tự khoá tài khoản của mình',
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }
    await this.assertNotSuperAdmin(id);
    return this.found(await this.users.lock(id, adminId, reason));
  }

  async unlock(id: string) {
    return this.found(await this.users.unlock(id));
  }

  /**
   * Không cho tự đổi để hệ thống luôn còn ít nhất một ADMIN đang dùng. Admin đổi được vai trò của
   * mọi người, kể cả admin khác, trừ super admin.
   */
  async setRole(id: string, adminId: string, role: Role) {
    if (id === adminId) {
      throw new AppError(
        ERROR_CODES.CANNOT_CHANGE_OWN_ROLE,
        'Bạn không thể tự đổi vai trò của mình',
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }
    await this.assertNotSuperAdmin(id);
    return this.found(await this.users.setRole(id, role));
  }

  /** Xoá hẳn tài khoản và mọi dữ liệu của người đó (bộ từ, lớp, tiến độ...). Không hoàn tác được. */
  async remove(id: string, adminId: string): Promise<void> {
    if (id === adminId) {
      throw new AppError(
        ERROR_CODES.CANNOT_DELETE_SELF,
        'Bạn không thể tự xoá tài khoản của mình ở trang quản trị',
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }
    await this.assertNotSuperAdmin(id);
    if (!(await this.users.delete(id))) throw notFound();
    await this.setCache.invalidateOwner(id);
  }

  /** Super admin khi cột `User.isSuperAdmin` bật hoặc email nằm trong `SUPER_ADMIN_EMAILS`. */
  private isSuperAdmin(user: { email: string; isSuperAdmin: boolean }) {
    return user.isSuperAdmin || this.superAdmins.has(user.email.toLowerCase());
  }

  private mark(user: AdminUser): AdminUser {
    return { ...user, isSuperAdmin: this.isSuperAdmin(user) };
  }

  private found(user: AdminUser | null) {
    if (!user) throw notFound();
    return ok(this.mark(user));
  }

  private async assertNotSuperAdmin(id: string) {
    const target = await this.users.findProtection(id);
    if (!target) throw notFound();
    if (this.isSuperAdmin(target)) {
      throw new AppError(
        ERROR_CODES.SUPER_ADMIN_PROTECTED,
        'Không thể thay đổi tài khoản super admin',
        HttpStatus.FORBIDDEN,
      );
    }
  }
}
