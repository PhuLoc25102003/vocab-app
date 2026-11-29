import { Injectable } from '@nestjs/common';
import type { RealtimeEvent } from '@vocab/shared';

export type RealtimeSink = (event: RealtimeEvent) => void;

/**
 * Sổ kết nối WebSocket đã xác thực theo người dùng (mỗi tab một sink). Service nào cần báo
 * realtime thì gọi `send`; không có kết nối thì bỏ qua. Chỉ đúng khi API chạy một instance (ADR 0005).
 */
@Injectable()
export class RealtimeHub {
  private readonly sinks = new Map<string, Set<RealtimeSink>>();

  register(userId: string, sink: RealtimeSink): () => void {
    const set = this.sinks.get(userId) ?? new Set<RealtimeSink>();
    set.add(sink);
    this.sinks.set(userId, set);
    return () => {
      set.delete(sink);
      if (set.size === 0) this.sinks.delete(userId);
    };
  }

  send(userId: string, event: RealtimeEvent): void {
    for (const sink of this.sinks.get(userId) ?? []) sink(event);
  }
}
