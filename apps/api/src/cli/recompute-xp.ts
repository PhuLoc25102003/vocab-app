import 'reflect-metadata';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { config as loadEnvFile } from 'dotenv';
import { PrismaModule } from '../infrastructure/prisma/prisma.module';
import {
  XpRecomputeRepository,
  type UserXpRecompute,
} from '../modules/study/xp-recompute.repository';

const USAGE = 'Cách dùng: npm run xp:recompute -w @vocab/api -- [--apply] [--all-history]';
const FLAGS = new Set(['--apply', '--all-history']);

/**
 * Mặc định chỉ đáp án từ lúc có hệ thống XP mới được XP, đáp án trước đó chỉ dựng lịch ôn.
 * `--all-history` tính XP cho cả lịch sử học trước đó.
 */
export function parseRecomputeArgs(
  argv: readonly string[],
): { apply: boolean; allHistory: boolean } | null {
  if (argv.some((arg) => !FLAGS.has(arg)) || new Set(argv).size !== argv.length) return null;
  return { apply: argv.includes('--apply'), allHistory: argv.includes('--all-history') };
}

/** Tóm tắt kết quả, chỉ in id người dùng, không in email. */
export function summarize(results: readonly UserXpRecompute[], apply: boolean): string {
  const changed = results.filter(({ before, after }) => before !== after);
  const before = results.reduce((sum, result) => sum + result.before, 0);
  const after = results.reduce((sum, result) => sum + result.after, 0);
  const lines = changed.map(
    ({ userId, before: from, after: to }) => `  ${userId}: ${from} → ${to}`,
  );
  return [
    ...lines,
    `${results.length} người dùng, ${changed.length} đổi XP, tổng ${before} → ${after} XP.`,
    apply ? 'Đã ghi XP mới.' : 'Chạy thử, chưa ghi gì. Thêm --apply để ghi.',
  ].join('\n');
}

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), PrismaModule],
  providers: [XpRecomputeRepository],
})
class RecomputeXpModule {}

async function main(): Promise<void> {
  loadEnvFile({ quiet: true });
  const args = parseRecomputeArgs(process.argv.slice(2));
  if (!args) {
    console.error(USAGE);
    process.exitCode = 1;
    return;
  }
  if (!process.env.DATABASE_URL) {
    console.error('Thiếu DATABASE_URL. Đặt trong apps/api/.env hoặc truyền khi chạy lệnh.');
    process.exitCode = 1;
    return;
  }
  const app = await NestFactory.createApplicationContext(RecomputeXpModule, { logger: ['error'] });
  try {
    const repo = app.get(XpRecomputeRepository);
    const results: UserXpRecompute[] = [];
    const xpFrom = args.allHistory ? undefined : ((await repo.findXpStart()) ?? undefined);
    for (const userId of await repo.findUserIds()) {
      const result = await repo.compute(userId, xpFrom);
      if (args.apply && result.before !== result.after) {
        await repo.apply(result);
      }
      results.push(result);
    }
    console.log(summarize(results, args.apply));
  } finally {
    await app.close();
  }
}

if (require.main === module) {
  void main();
}
