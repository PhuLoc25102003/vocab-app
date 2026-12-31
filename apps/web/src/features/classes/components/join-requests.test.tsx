import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  acceptJoinRequest,
  declineJoinRequest,
  listClassOptions,
  listTeacherJoinRequests,
} from '../api';
import { TeacherJoinRequests } from './join-requests';

vi.mock('../api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api')>()),
  acceptJoinRequest: vi.fn(),
  declineJoinRequest: vi.fn(),
  listClassOptions: vi.fn(),
  listTeacherJoinRequests: vi.fn(),
}));

const requests = (names: string[]) => ({
  data: names.map((studentName, i) => ({
    id: `r${i}`,
    studentName,
    createdAt: '2026-12-13T00:00:00.000Z',
  })),
  meta: { page: 1, limit: 50, total: names.length },
});
const classes = (names: string[]) =>
  names.map((name, i) => ({ id: `c${i}`, name })) as Awaited<ReturnType<typeof listClassOptions>>;

function renderPanel() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <TeacherJoinRequests />
    </QueryClientProvider>,
  );
}

describe('TeacherJoinRequests', () => {
  beforeEach(() => vi.clearAllMocks());

  it('không có ai xin thì không hiện', async () => {
    vi.mocked(listTeacherJoinRequests).mockResolvedValue(requests([]));
    const { container } = renderPanel();
    await waitFor(() => expect(listTeacherJoinRequests).toHaveBeenCalled());
    expect(container).toBeEmptyDOMElement();
  });

  it('một lớp thì nhận thẳng, nhiều lớp thì chọn lớp rồi nhận', async () => {
    vi.mocked(listTeacherJoinRequests).mockResolvedValue(requests(['Minh Anh']));
    vi.mocked(listClassOptions).mockResolvedValue(classes(['6A']));
    const { unmount } = renderPanel();
    await userEvent.click(await screen.findByRole('button', { name: 'Nhận vào 6A' }));
    expect(acceptJoinRequest).toHaveBeenCalledWith('r0', 'c0');
    unmount();

    vi.mocked(listClassOptions).mockResolvedValue(classes(['6A', '6B']));
    renderPanel();
    await userEvent.selectOptions(await screen.findByLabelText('Chọn lớp cho Minh Anh'), '6B');
    await userEvent.click(screen.getByRole('button', { name: 'Nhận' }));
    expect(acceptJoinRequest).toHaveBeenLastCalledWith('r0', 'c1');
  });

  it('từ chối yêu cầu', async () => {
    vi.mocked(listTeacherJoinRequests).mockResolvedValue(requests(['Người lạ']));
    vi.mocked(listClassOptions).mockResolvedValue(classes(['6A']));
    renderPanel();
    await userEvent.click(await screen.findByRole('button', { name: 'Từ chối' }));
    expect(declineJoinRequest).toHaveBeenCalledWith('r0');
  });
});
