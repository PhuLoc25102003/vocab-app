import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ACTIVE_WINDOW_MS, UserPresenceService } from './user-presence.service';

describe('UserPresenceService', () => {
  let presence: UserPresenceService;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-29T00:00:00Z'));
    presence = new UserPresenceService();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('còn kết nối WebSocket thì online, đóng kết nối cuối thì offline ngay', () => {
    presence.connect('u1');
    presence.connect('u1');
    presence.disconnect('u1');
    expect(presence.isOnline('u1')).toBe(true);
    vi.advanceTimersByTime(1000);
    presence.disconnect('u1');
    expect(presence.isOnline('u1')).toBe(false);
    expect(presence.getOnlineUserIds()).toEqual([]);
  });

  it('không nối được WebSocket nhưng vừa gọi API thì vẫn online trong 5 phút', () => {
    presence.recordActivity('u1');
    expect(presence.isOnline('u1')).toBe(true);
    expect(presence.getOnlineUserIds()).toEqual(['u1']);
    vi.advanceTimersByTime(ACTIVE_WINDOW_MS + 1);
    expect(presence.isOnline('u1')).toBe(false);
  });

  it('gọi API sau khi đã đóng kết nối thì online trở lại', () => {
    presence.connect('u1');
    presence.disconnect('u1');
    vi.advanceTimersByTime(1000);
    presence.recordActivity('u1');
    expect(presence.isOnline('u1')).toBe(true);
  });
});
