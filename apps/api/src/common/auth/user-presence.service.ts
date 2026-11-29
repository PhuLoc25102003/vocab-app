import { Injectable } from '@nestjs/common';

const FORGET_AFTER_MS = 24 * 60 * 60 * 1000;

export interface PresenceChange {
  userId: string;
  online: boolean;
  lastActiveAt: Date;
}

type PresenceListener = (change: PresenceChange) => void;

/**
 * Trạng thái online trong bộ nhớ: online khi còn ít nhất một kết nối WebSocket presence mở
 * (mỗi tab là một kết nối). `recordActivity` ghi lần gọi API gần nhất để hiện "hoạt động lần cuối".
 * Chỉ đúng khi API chạy một instance, xem ADR 0005.
 */
@Injectable()
export class UserPresenceService {
  private readonly lastSeen = new Map<string, number>();
  private readonly connections = new Map<string, number>();
  private readonly listeners = new Set<PresenceListener>();

  /** Ghi nhận hoạt động mới nhất của người dùng. */
  recordActivity(userId: string): void {
    const now = Date.now();
    this.lastSeen.set(userId, now);
    for (const [id, at] of this.lastSeen) {
      if (now - at > FORGET_AFTER_MS && !this.connections.has(id)) this.lastSeen.delete(id);
    }
  }

  getLastActive(userId: string): Date | null {
    const timestamp = this.lastSeen.get(userId);
    return timestamp ? new Date(timestamp) : null;
  }

  isOnline(userId: string): boolean {
    return this.connections.has(userId);
  }

  getOnlineUserIds(): string[] {
    return [...this.connections.keys()];
  }

  /** Mở thêm một kết nối; báo online khi đây là kết nối đầu tiên. */
  connect(userId: string): void {
    const count = this.connections.get(userId) ?? 0;
    this.connections.set(userId, count + 1);
    this.recordActivity(userId);
    if (count === 0) this.emit({ userId, online: true, lastActiveAt: new Date() });
  }

  /** Đóng một kết nối; báo offline khi không còn kết nối nào. */
  disconnect(userId: string): void {
    const count = this.connections.get(userId) ?? 0;
    if (count === 0) return;
    this.recordActivity(userId);
    if (count > 1) {
      this.connections.set(userId, count - 1);
      return;
    }
    this.connections.delete(userId);
    this.emit({ userId, online: false, lastActiveAt: new Date() });
  }

  /** Đăng ký nghe thay đổi online, offline; trả hàm huỷ đăng ký. */
  subscribe(listener: PresenceListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private emit(change: PresenceChange): void {
    for (const listener of this.listeners) listener(change);
  }
}
