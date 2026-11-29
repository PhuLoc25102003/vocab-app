import { Injectable, Logger, type OnModuleDestroy } from '@nestjs/common';
import { realtimeAuthMessageSchema, type PresenceEvent, type Role } from '@vocab/shared';
import { AccessTokenService } from '../../common/auth/access-token.service';
import { TokenUserRepository } from '../../common/auth/token-user.repository';
import { RealtimeHub, type RealtimeSink } from '../../common/realtime/realtime-hub.service';
import { UserPresenceService, type PresenceChange } from '../../common/auth/user-presence.service';
import { PresenceRepository } from './presence.repository';

export interface PresenceUser {
  id: string;
  role: Role;
}

/** Nghiệp vụ kết nối realtime: xác thực, đánh dấu online, offline và báo cho ADMIN. */
@Injectable()
export class PresenceService implements OnModuleDestroy {
  private readonly logger = new Logger(PresenceService.name);
  private readonly unsubscribe: () => void;
  private readonly adminSinks = new Set<RealtimeSink>();

  constructor(
    private readonly accessTokens: AccessTokenService,
    private readonly users: TokenUserRepository,
    private readonly presence: UserPresenceService,
    private readonly repository: PresenceRepository,
    private readonly hub: RealtimeHub,
  ) {
    this.unsubscribe = this.presence.subscribe((change) => this.onChange(change));
  }

  onModuleDestroy(): void {
    this.unsubscribe();
  }

  /** Đọc tin `auth` đầu tiên; token sai, hết hạn, tài khoản khoá hoặc đã đăng xuất mọi nơi thì `null`. */
  async authenticate(raw: string): Promise<PresenceUser | null> {
    let message: unknown;
    try {
      message = JSON.parse(raw);
    } catch {
      return null;
    }
    const parsed = realtimeAuthMessageSchema.safeParse(message);
    if (!parsed.success) return null;
    try {
      const claims = await this.accessTokens.verify(parsed.data.token);
      const user = await this.users.findActiveById(claims.sub);
      if (!user || user.tokenVersion !== claims.tv) return null;
      return { id: user.id, role: user.role };
    } catch {
      return null;
    }
  }

  /**
   * Kết nối đã xác thực: đánh dấu online, nhận sự kiện riêng của người dùng (thông báo mới) và,
   * với ADMIN, sự kiện online, offline của mọi người. Trả hàm gọi khi kết nối đóng.
   */
  connect(user: PresenceUser, sink: RealtimeSink): () => void {
    const unregister = this.hub.register(user.id, sink);
    if (user.role === 'ADMIN') this.adminSinks.add(sink);
    this.presence.connect(user.id);
    return () => {
      unregister();
      this.adminSinks.delete(sink);
      this.presence.disconnect(user.id);
    };
  }

  private onChange({ userId, online, lastActiveAt }: PresenceChange): void {
    void this.repository.touch(userId, lastActiveAt).catch((error: unknown) => {
      this.logger.warn(`Không lưu được lastSeenAt: ${String(error)}`);
    });
    const event: PresenceEvent = {
      type: 'presence',
      userId,
      online,
      lastActiveAt: lastActiveAt.toISOString(),
    };
    for (const sink of this.adminSinks) sink(event);
  }
}
