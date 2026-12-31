import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { SetOption } from '@vocab/shared';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createAssignment, listClassOptions, listMySetsForAssigning } from '../api';
import { AssignSetButton } from './assign-set-button';

const navigation = vi.hoisted(() => ({ push: vi.fn() }));
const toasts = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: navigation.push }) }));
vi.mock('sonner', () => ({ toast: toasts }));
vi.mock('../api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api')>()),
  createAssignment: vi.fn(),
  listClassOptions: vi.fn(),
  listMySetsForAssigning: vi.fn(),
}));

const set: SetOption = { id: 's1', title: 'Unit 1', visibility: 'PUBLIC', cardCount: 10 };

function renderButton(props: Partial<Parameters<typeof AssignSetButton>[0]> = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <AssignSetButton set={set} {...props} />
    </QueryClientProvider>,
  );
}

async function openDialog() {
  await userEvent.click(screen.getByRole('button', { name: 'Giao bài' }));
  return screen.findByRole('dialog', { name: 'Giao bài' });
}

describe('AssignSetButton', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(listClassOptions).mockResolvedValue([{ id: 'c1', name: 'Lớp 6A' }]);
    vi.mocked(createAssignment).mockResolvedValue({ id: 'a1', setTitle: 'Unit 1' } as Awaited<
      ReturnType<typeof createAssignment>
    >);
  });

  it('chỉ có một lớp thì chọn sẵn, giao xong mở được bài vừa giao', async () => {
    const onAssigned = vi.fn();
    const onClosed = vi.fn();
    renderButton({ onAssigned, onClosed });
    expect(listClassOptions).not.toHaveBeenCalled();

    const dialog = await openDialog();
    expect(dialog).toHaveTextContent('Unit 1');
    expect(await within(dialog).findByRole('combobox', { name: 'Lớp' })).toHaveValue('Lớp 6A');
    expect(within(dialog).queryByRole('combobox', { name: 'Bộ từ' })).not.toBeInTheDocument();
    expect(listMySetsForAssigning).not.toHaveBeenCalled();

    await userEvent.click(within(dialog).getByRole('button', { name: 'Giao bài' }));

    await waitFor(() => expect(onClosed).toHaveBeenCalledOnce());
    expect(createAssignment).toHaveBeenCalledWith('c1', expect.objectContaining({ setId: 's1' }));
    expect(onAssigned).toHaveBeenCalledOnce();
    const options = toasts.success.mock.calls[0]?.[1] as { action: { onClick: () => void } };
    options.action.onClick();
    expect(navigation.push).toHaveBeenCalledWith('/classes/c1/assignments/a1');
  });

  it('nhiều lớp thì phải chọn lớp mới giao được', async () => {
    vi.mocked(listClassOptions).mockResolvedValue([
      { id: 'c1', name: 'Lớp 6A' },
      { id: 'c2', name: 'Lớp 7B' },
    ]);
    renderButton();
    const dialog = await openDialog();
    const combobox = await within(dialog).findByRole('combobox', { name: 'Lớp' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Giao bài' }));
    expect(dialog).toHaveTextContent('Hãy chọn lớp');
    expect(createAssignment).not.toHaveBeenCalled();

    await userEvent.type(combobox, '7B');
    await userEvent.click(within(dialog).getByRole('option', { name: /Lớp 7B/ }));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Giao bài' }));
    await waitFor(() => expect(createAssignment).toHaveBeenCalledWith('c2', expect.anything()));
  });

  it('bộ riêng tư phải đồng ý cho lớp xem', async () => {
    renderButton({ set: { ...set, visibility: 'PRIVATE' } });
    const dialog = await openDialog();
    await within(dialog).findByRole('combobox', { name: 'Lớp' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Giao bài' }));
    expect(createAssignment).not.toHaveBeenCalled();

    await userEvent.click(
      within(dialog).getByRole('checkbox', { name: 'Cho học sinh trong lớp xem bộ này' }),
    );
    await userEvent.click(within(dialog).getByRole('button', { name: 'Giao bài' }));
    await waitFor(() =>
      expect(createAssignment).toHaveBeenCalledWith(
        'c1',
        expect.objectContaining({ shareToClass: true }),
      ),
    );
  });

  it('bộ một thẻ không chọn sẵn Ghép cặp vì API sẽ từ chối', async () => {
    renderButton({ set: { ...set, cardCount: 1 } });
    const dialog = await openDialog();
    await within(dialog).findByRole('combobox', { name: 'Lớp' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Giao bài' }));
    await waitFor(() => expect(createAssignment).toHaveBeenCalled());
    const [, dto] = vi.mocked(createAssignment).mock.calls[0] ?? [];
    expect(dto?.modes).not.toHaveLength(0);
    expect(dto?.modes).not.toContain('MATCH');
  });

  it('chưa có lớp thì chỉ đường tới trang Lớp học, không cho giao', async () => {
    vi.mocked(listClassOptions).mockResolvedValue([]);
    renderButton({ defaultOpen: true });
    const dialog = await screen.findByRole('dialog', { name: 'Giao bài' });
    expect(await within(dialog).findByRole('link', { name: 'Tới trang Lớp học' })).toHaveAttribute(
      'href',
      '/classes',
    );
    expect(within(dialog).queryByRole('button', { name: 'Giao bài' })).not.toBeInTheDocument();
  });

  it('không tải được lớp thì báo lỗi và thử lại được', async () => {
    vi.mocked(listClassOptions).mockRejectedValueOnce(new Error('mạng'));
    renderButton();
    const dialog = await openDialog();
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Không tải được lớp');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Thử lại' }));
    expect(await within(dialog).findByRole('combobox', { name: 'Lớp' })).toHaveValue('Lớp 6A');
  });
});
