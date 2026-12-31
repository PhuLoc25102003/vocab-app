import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAuthStore } from '@/features/auth/store';
import { DashboardScreen } from './dashboard-screen';

vi.mock('@/features/admin/components/admin-overview', () => ({
  AdminOverview: () => <div data-testid="admin-overview">Admin Overview</div>,
}));

vi.mock('@/features/classes/components/teacher-overview', () => ({
  TeacherOverview: () => <div data-testid="teacher-overview">Teacher Overview</div>,
}));

vi.mock('@/features/classes/components/class-work', () => ({
  ClassWork: () => <div data-testid="class-work">Class Work</div>,
}));

vi.mock('@/features/notifications/components/push-prompt', () => ({
  PushPrompt: () => null,
}));
vi.mock('@/features/leaderboard/components/leaderboard-preview', () => ({
  LeaderboardPreview: () => <div data-testid="leaderboard-preview">Leaderboard</div>,
}));
vi.mock('@/features/stats/components/xp-progress', () => ({
  XpProgress: () => <div data-testid="xp-progress">XP</div>,
}));
vi.mock('@/features/stats/components/weekly-summary', () => ({
  WeeklySummary: () => <div data-testid="weekly-summary">Weekly</div>,
}));
vi.mock('@/features/stats/components/stats-overview', () => ({
  StatsOverview: () => <div data-testid="stats-overview">Stats Overview</div>,
  DueReviewBanner: () => <div data-testid="due-review">Due Review</div>,
}));

vi.mock('@/features/stats/components/new-learner-only', () => ({ NewLearnerOnly: () => null }));
vi.mock('@/features/sets/components/recent-sets', () => ({
  RecentSets: () => <div data-testid="recent-sets">Recent Sets</div>,
}));

describe('DashboardScreen', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('với ADMIN: hiện AdminOverview ở trên cùng, khối gập mở cho Giáo viên & Học sinh ở dưới', async () => {
    useAuthStore.setState({
      status: 'authenticated',
      user: {
        id: 'admin1',
        email: 'admin@vocab.local',
        displayName: 'Admin User',
        role: 'ADMIN',
      },
    });

    const { container } = render(<DashboardScreen />);

    expect(await screen.findByTestId('admin-overview')).toBeInTheDocument();
    expect(screen.getByText('Giao diện Giáo viên & Học sinh')).toBeInTheDocument();
    expect(
      screen.getByText('Bấm để mở xem tổng quan các lớp bạn đang dạy, bài tập và việc học cá nhân'),
    ).toBeInTheDocument();
    // Khối đang đóng chưa mount các thành phần bên trong để tránh gọi API thừa.
    expect(screen.queryByTestId('class-work')).not.toBeInTheDocument();

    const details = container.querySelector('details');
    if (details) {
      details.open = true;
      fireEvent(details, new Event('toggle'));
    }
    expect(await screen.findByTestId('teacher-overview')).toBeInTheDocument();
    expect(screen.getByTestId('class-work')).toBeInTheDocument();
  });

  it('với TEACHER: hiện TeacherOverview ở trên, khối gập mở việc học cá nhân ở dưới', async () => {
    useAuthStore.setState({
      status: 'authenticated',
      user: {
        id: 'teacher1',
        email: 'teacher@vocab.local',
        displayName: 'Teacher User',
        role: 'TEACHER',
      },
    });

    const { container } = render(<DashboardScreen />);

    expect(screen.queryByTestId('admin-overview')).not.toBeInTheDocument();
    expect(await screen.findByTestId('teacher-overview')).toBeInTheDocument();
    expect(screen.getByText('Việc học của tôi')).toBeInTheDocument();
    expect(
      screen.getByText('Bấm để xem thống kê học tập và các bộ từ gần đây'),
    ).toBeInTheDocument();
    expect(screen.queryByTestId('stats-overview')).not.toBeInTheDocument();

    const details = container.querySelector('details');
    if (details) {
      details.open = true;
      fireEvent(details, new Event('toggle'));
    }
    expect(await screen.findByTestId('stats-overview')).toBeInTheDocument();
    expect(screen.getByTestId('recent-sets')).toBeInTheDocument();
  });

  it('với STUDENT: hiện trực tiếp bài tập lớp và việc học', () => {
    useAuthStore.setState({
      status: 'authenticated',
      user: {
        id: 'student1',
        email: 'student@vocab.local',
        displayName: 'Student User',
        role: 'STUDENT',
      },
    });

    render(<DashboardScreen />);

    expect(screen.queryByTestId('admin-overview')).not.toBeInTheDocument();
    expect(screen.queryByTestId('teacher-overview')).not.toBeInTheDocument();
    expect(screen.getByTestId('class-work')).toBeInTheDocument();
    expect(screen.getByTestId('xp-progress')).toBeInTheDocument();
    expect(screen.getByTestId('leaderboard-preview')).toBeInTheDocument();
    expect(screen.getByTestId('stats-overview')).toBeInTheDocument();
    expect(screen.getByTestId('recent-sets')).toBeInTheDocument();
  });
});
