import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  WebSocketGateway,
  type OnGatewayConnection,
  type OnGatewayDisconnect,
  type OnGatewayInit,
} from '@nestjs/websockets';
import { REALTIME_WS_PATH } from '@vocab/shared';
import type { IncomingMessage } from 'node:http';
import type { WebSocket } from 'ws';
import { parseCorsOrigins, type Env } from '../../config/env';
import { PresenceService } from './presence.service';

/** Mã đóng riêng của ứng dụng (4000–4999). `4401`: token sai hoặc hết hạn, web làm mới token. */
const CLOSE_UNAUTHORIZED = 4401;
/** Origin không nằm trong `CORS_ORIGINS`: làm mới token cũng vô ích. */
const CLOSE_FORBIDDEN_ORIGIN = 4403;
const AUTH_TIMEOUT_MS = 10_000;
const HEARTBEAT_MS = 30_000;
const MAX_MESSAGE_BYTES = 8 * 1024;

interface ClientState {
  authed: boolean;
  alive: boolean;
  cleanup: (() => void)[];
}

/**
 * WebSocket realtime (online, offline và thông báo mới). Gateway này không dùng `@SubscribeMessage` nên `AuthGuard` toàn cục
 * không chạy; client phải gửi `{ type: 'auth', token }` trong 10 giây đầu, không thì bị đóng.
 */
@WebSocketGateway({ path: REALTIME_WS_PATH, maxPayload: MAX_MESSAGE_BYTES })
export class PresenceGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(PresenceGateway.name);
  private readonly origins: string[];
  private readonly clients = new Map<WebSocket, ClientState>();
  private readonly heartbeat: NodeJS.Timeout;

  constructor(
    private readonly service: PresenceService,
    config: ConfigService<Env, true>,
  ) {
    this.origins = parseCorsOrigins(config.get('CORS_ORIGINS', { infer: true }));
    this.heartbeat = setInterval(() => this.ping(), HEARTBEAT_MS);
    this.heartbeat.unref();
  }

  afterInit(): void {
    // Dòng này có trong log Render nghĩa là bản deploy đã có WebSocket.
    this.logger.log(
      `WebSocket realtime tại ${REALTIME_WS_PATH}, origin: ${this.origins.join(', ')}`,
    );
  }

  handleConnection(client: WebSocket, request: IncomingMessage): void {
    const origin = request.headers.origin;
    if (origin && !this.origins.includes(origin)) {
      this.logger.warn(`Từ chối WebSocket từ origin ${origin}, thêm vào CORS_ORIGINS nếu là web`);
      client.close(CLOSE_FORBIDDEN_ORIGIN, 'origin');
      return;
    }
    const state: ClientState = { authed: false, alive: true, cleanup: [] };
    this.clients.set(client, state);
    const timer = setTimeout(() => {
      if (!state.authed) client.close(CLOSE_UNAUTHORIZED, 'auth');
    }, AUTH_TIMEOUT_MS);
    state.cleanup.push(() => clearTimeout(timer));
    client.on('pong', () => {
      state.alive = true;
    });
    client.once('message', (data: Buffer) => void this.authenticate(client, state, String(data)));
  }

  handleDisconnect(client: WebSocket): void {
    const state = this.clients.get(client);
    if (!state) return;
    this.clients.delete(client);
    for (const fn of state.cleanup) fn();
  }

  private async authenticate(client: WebSocket, state: ClientState, raw: string): Promise<void> {
    const user = await this.service.authenticate(raw);
    // Client có thể đã đóng trong lúc chờ database.
    if (!this.clients.has(client)) return;
    if (!user) {
      client.close(CLOSE_UNAUTHORIZED, 'auth');
      return;
    }
    state.authed = true;
    state.cleanup.push(
      this.service.connect(user, (event) => {
        if (client.readyState === client.OPEN) client.send(JSON.stringify(event));
      }),
    );
  }

  /** Kết nối không trả pong sau một nhịp (mạng rớt, máy ngủ) thì cắt để báo offline. */
  private ping(): void {
    for (const [client, state] of this.clients) {
      if (!state.alive) {
        client.terminate();
        continue;
      }
      state.alive = false;
      client.ping();
    }
  }
}
