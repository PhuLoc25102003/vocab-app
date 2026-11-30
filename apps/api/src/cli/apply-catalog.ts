import 'reflect-metadata';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { emailSchema } from '@vocab/shared';
import { config as loadEnvFile } from 'dotenv';
import { PrismaModule } from '../infrastructure/prisma/prisma.module';
import { CatalogRepository } from '../modules/sets/catalog.repository';
import { tagsForTitle } from './catalog/existing-tags';
import { imageFor } from './catalog/images';
import { CATALOG_SETS, type CatalogSet } from './catalog/topic-sets';

const USAGE = 'Cách dùng: npm run catalog:apply -w @vocab/api -- <email ADMIN> [--write] [--retag]';
const FLAGS = new Set(['--write', '--retag']);

export type CatalogArgs =
  { ok: true; email: string; write: boolean; retag: boolean } | { ok: false; message: string };

export function parseCatalogArgs(argv: readonly string[]): CatalogArgs {
  const write = argv.includes('--write');
  const retag = argv.includes('--retag');
  const rest = argv.filter((arg) => !FLAGS.has(arg));
  if (rest.length !== 1) return { ok: false, message: USAGE };
  const email = emailSchema.safeParse(rest[0]);
  if (!email.success) return { ok: false, message: `Email không hợp lệ: ${rest[0]}` };
  return { ok: true, email: email.data, write, retag };
}

/** Thẻ kèm ảnh đã duyệt. Từ trừu tượng không có ảnh. */
export function toCatalogInput({ cards, ...set }: CatalogSet) {
  const withImages = cards.map(([term, definition]) => ({
    term,
    definition,
    imageUrl: imageFor(term, set.topic),
  }));
  return {
    ...set,
    grade: null,
    gradeMax: null,
    series: null,
    seriesOrder: null,
    coverImageUrl: withImages.find((card) => card.imageUrl)?.imageUrl ?? null,
    cards: withImages,
  };
}

export interface CatalogReport {
  tagged: string[];
  untouched: string[];
  created: string[];
  skipped: string[];
}

/**
 * Gắn nhãn cho bộ của ADMIN theo tên bộ và tạo các bộ chủ đề, bộ dịp lễ còn thiếu.
 * Chạy lại an toàn: bộ đã có nhãn hay đã có bộ trùng tên thì bỏ qua.
 */
export async function runCatalog(
  repo: CatalogRepository,
  ownerId: string,
  write: boolean,
  /** Ghi đè nhãn của bộ khớp luật, dùng khi luật gắn nhãn thay đổi. */
  retag = false,
): Promise<CatalogReport> {
  const report: CatalogReport = { tagged: [], untouched: [], created: [], skipped: [] };
  const owned = await repo.findOwnedSets(ownerId);
  const catalogTitles = new Set(CATALOG_SETS.map(({ title }) => title));
  // Bộ mẫu đã có nhãn từ lúc tạo, không cần báo lại.
  for (const set of owned.filter(({ title }) => !catalogTitles.has(title))) {
    const tags = tagsForTitle(set.title);
    const hasTags = [set.category, set.topic, set.level, set.grade, set.series].some(
      (value) => value !== null,
    );
    if (!tags || (hasTags && !retag)) {
      report.untouched.push(set.title);
      continue;
    }
    if (!write || (await repo.tag(set.id, tags, retag))) report.tagged.push(set.title);
  }
  const titles = new Set(owned.map(({ title }) => title));
  for (const set of CATALOG_SETS) {
    if (titles.has(set.title)) {
      report.skipped.push(set.title);
      continue;
    }
    if (write) await repo.createPublicSet(ownerId, toCatalogInput(set));
    report.created.push(set.title);
  }
  return report;
}

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), PrismaModule],
  providers: [CatalogRepository],
})
class CatalogModule {}

async function main(): Promise<void> {
  loadEnvFile({ quiet: true });
  const args = parseCatalogArgs(process.argv.slice(2));
  if (!args.ok) {
    console.error(args.message);
    process.exitCode = 1;
    return;
  }
  if (!process.env.DATABASE_URL) {
    console.error('Thiếu DATABASE_URL. Đặt trong apps/api/.env hoặc truyền khi chạy lệnh.');
    process.exitCode = 1;
    return;
  }
  const app = await NestFactory.createApplicationContext(CatalogModule, { logger: ['error'] });
  try {
    const repo = app.get(CatalogRepository);
    const owner = await repo.findUserByEmail(args.email);
    if (owner?.role !== 'ADMIN') {
      console.error(`${args.email} không phải tài khoản ADMIN.`);
      process.exitCode = 1;
      return;
    }
    const report = await runCatalog(repo, owner.id, args.write, args.retag);
    console.log(args.write ? 'Đã ghi:' : 'Chạy thử, thêm --write để ghi:');
    console.log(`- Gắn nhãn ${report.tagged.length} bộ, giữ nguyên ${report.untouched.length} bộ.`);
    console.log(`- Tạo ${report.created.length} bộ mới, bỏ qua ${report.skipped.length} bộ đã có.`);
    if (report.untouched.length) console.log(`  Không gắn nhãn: ${report.untouched.join('; ')}`);
  } finally {
    await app.close();
  }
}

if (require.main === module) {
  void main();
}
