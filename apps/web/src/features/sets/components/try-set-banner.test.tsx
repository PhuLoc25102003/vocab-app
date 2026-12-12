import type { PublicSetSummary } from '@vocab/shared';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { pickTrySet, TrySetBanner } from './try-set-banner';

const makeSet = (overrides: Partial<PublicSetSummary>): PublicSetSummary => ({
  id: 's1',
  ownerId: 'u1',
  title: 'Sample',
  description: null,
  termLang: 'en',
  defLang: 'vi',
  visibility: 'PUBLIC',
  cardCount: 10,
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
  owner: { displayName: 'Admin', avatarUrl: null },
  ...overrides,
});

describe('pickTrySet & TrySetBanner', () => {
  it('ưu tiên bộ giáo trình/chủ đề quen thuộc 8–25 thẻ thay vì bộ 1 thẻ', () => {
    const sets = [
      makeSet({ id: 'tiny', title: 'Uni 1', cardCount: 1 }),
      makeSet({
        id: 'textbook-school',
        title: 'School & Classroom',
        cardCount: 15,
        topic: 'school',
        series: 'global-success',
        coverImageUrl: 'https://res.cloudinary.com/demo/image/upload/v1/school.jpg',
      }),
      makeSet({ id: 'huge', title: '100 words', cardCount: 100 }),
    ];

    expect(pickTrySet(sets)?.id).toBe('textbook-school');
  });

  it('nút học thử trỏ về trang chi tiết công khai để học thử đủ kỹ năng', () => {
    const set = makeSet({
      id: 'school-1',
      title: 'School Vocabulary',
      cardCount: 12,
      topic: 'school',
    });
    render(<TrySetBanner sets={[set]} />);

    const link = screen.getByRole('link', { name: /Học thử/i });
    expect(link).toHaveAttribute('href', '/public/sets/school-1');
  });
});
