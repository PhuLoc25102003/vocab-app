'use client';

import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { getXpSummary, XP_SUMMARY_KEY } from '../api';

/**
 * Hiện gợi ý khởi đầu cho người học mới (dưới 500 XP) để sau khi học thử 1–2 từ quay ra Tổng quan
 * vẫn còn thấy nút "Vào lớp của thầy cô" và "Tôi là giáo viên". Người dùng có thể bấm đóng thủ công.
 */
const NEW_LEARNER_XP_THRESHOLD = 500;

export function NewLearnerOnly({ children }: { children: ReactNode }) {
  const xp = useQuery({ queryKey: XP_SUMMARY_KEY, queryFn: getXpSummary });
  return xp.data !== undefined && xp.data.totalXp < NEW_LEARNER_XP_THRESHOLD ? children : null;
}
