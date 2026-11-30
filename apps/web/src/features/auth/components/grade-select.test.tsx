import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { Account } from '@vocab/shared';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { changeGrade } from '../api';
import { ACCOUNT_KEY } from '../hooks/use-account';
import { GradeSelect } from './grade-select';

vi.mock('../api');

describe('GradeSelect', () => {
  it('lưu lớp đã chọn và cập nhật dữ liệu tài khoản', async () => {
    vi.mocked(changeGrade).mockResolvedValue();
    const client = new QueryClient();
    client.setQueryData<Partial<Account>>(ACCOUNT_KEY, { id: 'u1', grade: null });
    render(
      <QueryClientProvider client={client}>
        <GradeSelect value={null} />
      </QueryClientProvider>,
    );

    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Lớp đang học' }), '7');

    expect(vi.mocked(changeGrade).mock.calls[0]?.[0]).toBe(7);
    await waitFor(() => expect(client.getQueryData<Account>(ACCOUNT_KEY)?.grade).toBe(7));
  });
});
