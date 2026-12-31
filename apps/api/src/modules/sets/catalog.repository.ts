import { Injectable } from '@nestjs/common';
import type { SetCategory, SetLevel } from '@vocab/shared';
import { BaseRepository } from '../../common/base/base.repository';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';

export interface CatalogTagsInput {
  category: SetCategory;
  topic: string | null;
  level: SetLevel | null;
  grade: number | null;
  gradeMax: number | null;
  series: string | null;
  seriesOrder: number | null;
}

export interface CatalogSetInput extends CatalogTagsInput {
  title: string;
  description: string;
  coverImageUrl: string | null;
  cards: { term: string; definition: string; imageUrl: string | null }[];
}

/** Ghi nhãn và bộ từ mẫu cho lệnh `catalog:apply`. Chỉ dùng trong CLI. */
@Injectable()
export class CatalogRepository extends BaseRepository {
  constructor(prisma: PrismaService) {
    super(prisma);
  }

  findUserByEmail(email: string) {
    return this.prisma.user.findFirst({
      where: { email, deletedAt: null },
      select: { id: true, role: true },
    });
  }

  findOwnedSets(ownerId: string) {
    return this.prisma.studySet.findMany({
      where: { ownerId, deletedAt: null },
      select: {
        id: true,
        title: true,
        category: true,
        topic: true,
        level: true,
        grade: true,
        series: true,
      },
      orderBy: { title: 'asc' },
    });
  }

  /** Mặc định chỉ ghi khi bộ chưa có nhãn nào, để không đè nhãn đã sửa tay. */
  async tag(id: string, tags: CatalogTagsInput, overwrite = false): Promise<boolean> {
    const untagged = { category: null, topic: null, level: null, grade: null, series: null };
    const { count } = await this.prisma.studySet.updateMany({
      where: { id, ...(overwrite ? {} : untagged) },
      data: tags,
    });
    return count > 0;
  }

  createPublicSet(ownerId: string, { cards, ...set }: CatalogSetInput) {
    return this.prisma.$transaction(async (tx) => {
      const created = await tx.studySet.create({
        data: { ...set, ownerId, visibility: 'PUBLIC', cardCount: cards.length },
        select: { id: true },
      });
      await tx.card.createMany({
        data: cards.map((card, position) => ({ ...card, position, setId: created.id })),
      });
      return created;
    });
  }
}
