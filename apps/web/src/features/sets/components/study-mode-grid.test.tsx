import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { STUDY_ENTRIES } from '../labels';
import { StudyModeGrid } from './study-mode-grid';

describe('StudyModeGrid', () => {
  it('nút "Bắt đầu học" mở lộ trình, lưới có đủ các chế độ kể cả Flashcard', () => {
    render(<StudyModeGrid setId="s1" />);

    const start = screen.getByRole('link', { name: 'Bắt đầu học' });
    expect(start).toHaveAttribute('href', '/sets/s1/study/path');
    expect(start).toHaveAccessibleDescription(/đi lần lượt mọi chế độ/);
    const items = within(screen.getByRole('list')).getAllByRole('link');
    expect(items).toHaveLength(STUDY_ENTRIES.length);
    expect(screen.getByRole('link', { name: /^Flashcard/ })).toHaveAttribute(
      'href',
      '/sets/s1/study/flashcard',
    );
    expect(screen.getByText('Ghép từ với nghĩa thật nhanh')).toBeInTheDocument();
  });

  it('xếp các chế độ đúng thứ tự lộ trình từ dễ đến khó', () => {
    render(<StudyModeGrid setId="s1" />);

    const hrefs = within(screen.getByRole('list'))
      .getAllByRole('link')
      .map((link) => link.getAttribute('href'));
    expect(hrefs).toEqual([
      '/sets/s1/study/flashcard',
      '/sets/s1/study/mcq',
      '/sets/s1/study/match',
      '/sets/s1/study/learn',
      '/sets/s1/study/write',
      '/sets/s1/study/dictation',
      '/sets/s1/study/cloze',
      '/sets/s1/study/speak',
      '/sets/s1/study/sentence',
      '/sets/s1/study/test',
      '/sets/s1/study/word_rain',
    ]);
  });

  it('giữ query param ?from=explore khi xem từ Khám phá', () => {
    render(<StudyModeGrid setId="s1" fromExplore />);

    const start = screen.getByRole('link', { name: 'Bắt đầu học' });
    expect(start).toHaveAttribute('href', '/sets/s1/study/path?from=explore');
    expect(screen.getByRole('link', { name: /^Flashcard/ })).toHaveAttribute(
      'href',
      '/sets/s1/study/flashcard?from=explore',
    );
  });
});
