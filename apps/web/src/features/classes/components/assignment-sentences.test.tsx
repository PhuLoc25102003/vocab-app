import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { AssignmentSentence } from '@vocab/shared';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { getAssignmentSentences } from '../api';
import { AssignmentSentences } from './assignment-sentences';

vi.mock('../api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api')>()),
  getAssignmentSentences: vi.fn(),
}));

const row = (displayName: string, sentence: string, extra: Partial<AssignmentSentence>) => ({
  userId: displayName,
  displayName,
  term: 'apple',
  sentence,
  isCorrect: true,
  feedback: null,
  createdAt: new Date('2026-12-10T08:00:00Z'),
  ...extra,
});

describe('AssignmentSentences (issue #501)', () => {
  it('xếp câu chưa đạt lên trước và đếm theo mức', async () => {
    vi.mocked(getAssignmentSentences).mockResolvedValue([
      row('An', 'My mom bought green apples.', {
        feedback: { score: 2, corrected: '', comment: 'Tốt.', aiGraded: true },
      }),
      row('Bình', 'The apple drives a car.', {
        isCorrect: false,
        feedback: { score: 0, corrected: '', comment: 'Sai nghĩa.', aiGraded: true },
      }),
    ]);
    render(
      <QueryClientProvider client={new QueryClient()}>
        <AssignmentSentences classId="c1" assignmentId="a1" />
      </QueryClientProvider>,
    );
    expect(await screen.findByText('2 câu: 1 tốt, 0 cần sửa, 1 chưa đạt')).toBeInTheDocument();
    const items = screen.getAllByRole('listitem');
    expect(items[0]).toHaveTextContent('Bình');
    expect(items[0]).toHaveTextContent('Chưa đạt');
    expect(items[1]).toHaveTextContent('My mom bought green apples.');
  });
});
