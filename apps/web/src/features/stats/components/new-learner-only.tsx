'use client';

import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { getXpSummary, XP_SUMMARY_KEY } from '../api';

/** Chỉ hiện nội dung cho người chưa học lần nào (chưa có XP). Dùng chung dữ liệu với thẻ XP. */
export function NewLearnerOnly({ children }: { children: ReactNode }) {
  const xp = useQuery({ queryKey: XP_SUMMARY_KEY, queryFn: getXpSummary });
  return xp.data?.totalXp === 0 ? children : null;
}
