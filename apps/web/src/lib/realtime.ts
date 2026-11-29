import { REALTIME_WS_PATH, realtimeEventSchema, type RealtimeEvent } from '@vocab/shared';
import { accessToken, BROWSER_API_URL } from './http';

/** Server đóng với mã này khi token sai hoặc hết hạn: làm mới token rồi nối lại. Mã khác chỉ nối lại. */
const CLOSE_UNAUTHORIZED = 4401;
const MAX_BACKOFF_MS = 30_000;

type Listener = (event: RealtimeEvent) => void;

/**
 * Địa chỉ WebSocket: `NEXT_PUBLIC_WS_URL`, thiếu thì đổi `NEXT_PUBLIC_API_URL` đầy đủ sang `ws(s)`.
 * API gọi qua đường dẫn tương đối (Vercel chuyển tiếp) mà không đặt biến thì không có realtime.
 */
export function realtimeUrl(
  wsUrl = process.env.NEXT_PUBLIC_WS_URL,
  apiUrl = BROWSER_API_URL,
): string | null {
  if (wsUrl) return wsUrl;
  if (!/^https?:\/\//.test(apiUrl)) return null;
  const origin = new URL(apiUrl).origin.replace(/^http/, 'ws');
  return `${origin}${REALTIME_WS_PATH}`;
}

const listeners = new Set<Listener>();
let users = 0;
let socket: WebSocket | null = null;
let retryTimer: ReturnType<typeof setTimeout> | null = null;
let attempts = 0;
let refreshNext = false;

/** Nghe sự kiện realtime; trả hàm huỷ. Không tự mở kết nối, xem `startRealtime`. */
export function subscribeRealtime(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Mở kết nối dùng chung cho tab (đếm số nơi gọi); trả hàm đóng. */
export function startRealtime(): () => void {
  users += 1;
  if (users === 1) {
    window.addEventListener('online', reconnectNow);
    document.addEventListener('visibilitychange', onVisible);
    void connect();
  }
  return () => {
    users -= 1;
    if (users > 0) return;
    window.removeEventListener('online', reconnectNow);
    document.removeEventListener('visibilitychange', onVisible);
    if (retryTimer) clearTimeout(retryTimer);
    retryTimer = null;
    const current = socket;
    socket = null;
    current?.close();
  };
}

async function connect(): Promise<void> {
  const url = realtimeUrl();
  if (!url || users === 0 || socket) return;
  const token = await accessToken({ refresh: refreshNext });
  refreshNext = false;
  if (!token || users === 0 || socket) return;

  const ws = new WebSocket(url);
  socket = ws;
  ws.onopen = () => ws.send(JSON.stringify({ type: 'auth', token }));
  ws.onmessage = ({ data }) => {
    attempts = 0;
    let parsed: unknown;
    try {
      parsed = JSON.parse(String(data));
    } catch {
      return;
    }
    const event = realtimeEventSchema.safeParse(parsed);
    if (event.success) for (const listener of listeners) listener(event.data);
  };
  ws.onclose = ({ code }) => {
    if (socket !== ws) return;
    socket = null;
    if (code === CLOSE_UNAUTHORIZED) refreshNext = true;
    scheduleRetry();
  };
}

function scheduleRetry(): void {
  if (users === 0 || retryTimer) return;
  const delay = Math.min(MAX_BACKOFF_MS, 1000 * 2 ** attempts);
  attempts += 1;
  retryTimer = setTimeout(() => {
    retryTimer = null;
    void connect();
  }, delay);
}

function reconnectNow(): void {
  if (socket || users === 0) return;
  if (retryTimer) clearTimeout(retryTimer);
  retryTimer = null;
  attempts = 0;
  void connect();
}

function onVisible(): void {
  if (document.visibilityState === 'visible') reconnectNow();
}
