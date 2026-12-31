import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { REALTIME_WS_PATH, realtimeEventSchema, type RealtimeEvent } from '@vocab/shared';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { WebSocket } from 'ws';
import { AccessTokenService } from '../src/common/auth/access-token.service';
import { PrismaService } from '../src/infrastructure/prisma/prisma.service';
import { NotificationsService } from '../src/modules/notifications/notifications.service';
import { createTestApp } from './support/app';
import { resetDatabase } from './support/database';

interface Client {
  socket: WebSocket;
  events: RealtimeEvent[];
  next: (match: (event: RealtimeEvent) => boolean) => Promise<RealtimeEvent>;
  closed: Promise<number>;
}

describe('WebSocket realtime', () => {
  let app: NestFastifyApplication;
  let prisma: PrismaService;
  let url: string;
  const sockets: WebSocket[] = [];

  const createUser = async (name: string, role: 'STUDENT' | 'ADMIN' = 'STUDENT') => {
    const user = await prisma.user.create({
      data: { email: `${name}@example.com`, displayName: name, role },
    });
    return { id: user.id, token: await app.get(AccessTokenService).sign(user) };
  };

  /** Mở kết nối, gửi tin `auth` (nếu có token) và gom sự kiện server gửi về. */
  const open = async (token: string | null): Promise<Client> => {
    const socket = new WebSocket(url);
    sockets.push(socket);
    const events: RealtimeEvent[] = [];
    const waiters: {
      match: (event: RealtimeEvent) => boolean;
      resolve: (e: RealtimeEvent) => void;
    }[] = [];
    socket.on('message', (data: Buffer) => {
      const event = realtimeEventSchema.parse(JSON.parse(String(data)));
      events.push(event);
      for (const waiter of waiters.filter((w) => w.match(event))) {
        waiters.splice(waiters.indexOf(waiter), 1);
        waiter.resolve(event);
      }
    });
    const closed = new Promise<number>((resolve) => socket.on('close', (code) => resolve(code)));
    await new Promise((resolve) => socket.once('open', resolve));
    if (token) socket.send(JSON.stringify({ type: 'auth', token }));
    return {
      socket,
      events,
      closed,
      next: (match) =>
        new Promise((resolve) => {
          const found = events.find(match);
          if (found) resolve(found);
          else waiters.push({ match, resolve });
        }),
    };
  };

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    await app.listen(0, '127.0.0.1');
    const address = app.getHttpServer().address();
    if (!address || typeof address === 'string') throw new Error('Không lấy được cổng');
    url = `ws://127.0.0.1:${address.port}${REALTIME_WS_PATH}`;
  });

  beforeEach(async () => {
    await resetDatabase(prisma);
  });

  afterAll(async () => {
    for (const socket of sockets) socket.terminate();
    await app.close();
  });

  it('token sai thì đóng kết nối với mã 4401', async () => {
    const client = await open('khong-phai-token');
    expect(await client.closed).toBe(4401);
  });

  it('origin lạ thì đóng với mã 4403 để web không làm mới token vô ích', async () => {
    const socket = new WebSocket(url, { origin: 'https://evil.example' });
    sockets.push(socket);
    const code = await new Promise<number>((resolve) => socket.on('close', (c) => resolve(c)));
    expect(code).toBe(4403);
  });

  it('ADMIN thấy người dùng online, offline và lastSeenAt được lưu', async () => {
    const admin = await createUser('admin', 'ADMIN');
    const student = await createUser('hs');
    const watcher = await open(admin.token);
    await watcher.next((e) => e.type === 'presence' && e.userId === admin.id);

    const tab = await open(student.token);
    const online = await watcher.next((e) => e.type === 'presence' && e.userId === student.id);
    expect(online).toMatchObject({ online: true });

    tab.socket.close();
    const offline = await watcher.next(
      (e) => e.type === 'presence' && e.userId === student.id && !e.online,
    );
    expect(offline).toMatchObject({ online: false });
    await expect
      .poll(async () => (await prisma.user.findUnique({ where: { id: student.id } }))?.lastSeenAt)
      .not.toBeNull();
  });

  it('học sinh không nhận sự kiện presence, nhưng nhận ngay thông báo mới của mình', async () => {
    const student = await createUser('hs');
    const other = await createUser('khac');
    const client = await open(student.token);
    const otherClient = await open(other.token);
    await new Promise((resolve) => setTimeout(resolve, 200));

    await app.get(NotificationsService).notify([student.id], {
      type: 'BADGE_EARNED',
      data: { badge: 'FIRST_SESSION' },
      href: '/stats',
    });
    expect(await client.next((e) => e.type === 'notification')).toEqual({ type: 'notification' });
    expect(client.events.some((e) => e.type === 'presence')).toBe(false);
    expect(otherClient.events).toHaveLength(0);
  });
});
