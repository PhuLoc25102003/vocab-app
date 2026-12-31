'use client';

import { normalizeSearch } from '@vocab/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { AdminClassItem, AdminTeacherItem, AdminUnassignedStudent } from '@vocab/shared';
import { Lock, School, Unlock, UserCheck, UserMinus, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import {
  DataTableCell,
  DataTableContainer,
  DataTableHeader,
  DataTableRow,
  TABLE_ROW_CLASS,
  tableCols,
} from '@/components/common/data-table';
import { EmptyState } from '@/components/common/empty-state';
import { ErrorState } from '@/components/common/error-state';
import {
  ListFilter,
  ListNoMatch,
  ListPager,
  ListPanel,
  ListToolbar,
} from '@/components/common/list-panel';
import { LoadingState } from '@/components/common/loading-state';
import { UserAvatar } from '@/components/common/user-avatar';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { formErrorMessage } from '@/lib/form-errors';
import { HttpError } from '@/lib/http';
import { formatDate } from '@/lib/format-date';
import type { Locale } from '@/lib/i18n/config';
import { cn } from '@/lib/utils';
import { adminKeys, getAdminClassesOverview, unlockUser } from '../api';
import { AssignClassDialog } from './assign-class-dialog';
import { LockDialog } from './lock-dialog';
import { ROW_LEAD, RowExpander } from './row-actions';

const TEACHERS_PAGE_SIZE = 5;
const UNASSIGNED_PAGE_SIZE = 10;

const TEACHER_GRID = 'minmax(220px, 2fr) minmax(110px, 1fr) minmax(130px, 1fr) 44px';
const CLASS_GRID =
  'minmax(170px, 1.8fr) minmax(120px, 1fr) minmax(110px, 0.9fr) minmax(130px, 1fr) minmax(120px, 0.9fr) 44px';
const CLASS_STUDENT_GRID = 'minmax(180px, 1.5fr) minmax(200px, 1.8fr) minmax(150px, 1fr)';
const UNASSIGNED_GRID =
  'minmax(170px, 1.4fr) minmax(190px, 1.6fr) minmax(130px, 1fr) minmax(140px, 1.1fr) minmax(180px, 1fr)';

type TeacherFilterTab = 'all' | 'has_classes' | 'no_classes';
type TeacherSortOption = 'name_asc' | 'most_classes' | 'most_students' | 'newest';

type UnassignedStatusTab = 'all' | 'active' | 'locked';
type UnassignedSortOption = 'newest' | 'oldest' | 'name_asc' | 'email_asc';

function StatTile({
  label,
  value,
  icon: Icon,
  colorClass,
  bgClass,
}: {
  label: string;
  value: number;
  icon: typeof School;
  colorClass: string;
  bgClass: string;
}) {
  return (
    <div className="glass-surface flex min-w-0 items-center gap-3 rounded-xl border border-border p-3 sm:gap-3.5 sm:p-4">
      <span
        aria-hidden
        className={cn(
          'flex size-8 shrink-0 items-center justify-center rounded-lg sm:size-11',
          bgClass,
          colorClass,
        )}
      >
        <Icon className="size-4 sm:size-5" />
      </span>
      <div className="flex min-w-0 flex-1 items-center justify-between gap-2 sm:flex-col sm:items-start sm:gap-0">
        <span className="min-w-0 text-small leading-tight text-text-muted">{label}</span>
        <span className="text-h3 font-bold tabular-nums text-text sm:text-h2">{value}</span>
      </div>
    </div>
  );
}

function TeacherClassRow({ item }: { item: AdminClassItem }) {
  const { t, i18n } = useTranslation('admin');
  const [studentsExpanded, setStudentsExpanded] = useState(false);

  return (
    <div className="rounded-xl border border-border bg-surface p-3">
      <div style={tableCols(CLASS_GRID)} className={cn(TABLE_ROW_CLASS, 'relative')}>
        {/* Tên lớp */}
        <DataTableCell phone={ROW_LEAD}>
          <span className="font-semibold text-text text-body truncate block" title={item.name}>
            {item.name}
          </span>
          {item.description ? (
            <p className="text-small text-text-muted truncate block" title={item.description}>
              {item.description}
            </p>
          ) : null}
        </DataTableCell>

        {/* Mã tham gia */}
        <DataTableCell phone={{ span: 6 }}>
          <span className="rounded-sm bg-primary-soft px-2 py-0.5 font-mono text-tiny font-medium text-primary whitespace-nowrap inline-block">
            {t('classes.code')}: {item.joinCode}
          </span>
        </DataTableCell>

        {/* Số học sinh */}
        <DataTableCell
          align="center"
          phone={{ span: 6, end: true }}
          className="text-small text-text-muted tabular-nums whitespace-nowrap"
        >
          {t('classes.membersCount', { count: item.memberCount })}
        </DataTableCell>

        {/* Số bài tập */}
        <DataTableCell
          align="center"
          phone={{ span: 6, end: true, last: true }}
          className="text-small text-text-muted tabular-nums whitespace-nowrap"
        >
          {t('classes.assignmentsCount', { count: item.assignmentCount })}
        </DataTableCell>

        {/* Trạng thái */}
        <DataTableCell align="center" phone={{ span: 6 }}>
          {item.archivedAt ? (
            <span className="rounded-sm bg-border px-2 py-0.5 text-tiny text-text-muted whitespace-nowrap inline-block">
              {t('classes.archived')}
            </span>
          ) : (
            <span className="rounded-sm bg-success-soft px-2 py-0.5 text-tiny font-medium text-success whitespace-nowrap inline-block">
              {t('active')}
            </span>
          )}
        </DataTableCell>

        {item.members.length > 0 ? (
          <RowExpander
            label={t('classes.viewStudents', { name: item.name })}
            expanded={studentsExpanded}
            onToggle={() => setStudentsExpanded((prev) => !prev)}
          />
        ) : null}
      </div>

      {/* Danh sách học sinh bên trong lớp */}
      {studentsExpanded ? (
        <div className="mt-3 rounded-xl border border-border bg-bg p-3">
          <h5 className="mb-2 text-tiny font-semibold uppercase tracking-wider text-text-muted">
            {t('classes.studentList')} ({item.members.length})
          </h5>
          <DataTableContainer minWidth={600}>
            <DataTableHeader
              gridTemplateColumns={CLASS_STUDENT_GRID}
              className="static"
              columns={[
                { label: t('classes.thStudent') },
                { label: t('classes.thEmail') },
                { label: t('classes.thJoinedAt'), align: 'right' },
              ]}
            />
            <div className="flex flex-col divide-y divide-border">
              {item.members.map((member) => {
                const joinedDate = formatDate(member.joinedAt, i18n.language as Locale);
                return (
                  <div
                    key={member.id}
                    style={tableCols(CLASS_STUDENT_GRID)}
                    className={cn(TABLE_ROW_CLASS, 'gap-y-1 py-2 text-small')}
                  >
                    <DataTableCell className="flex items-center gap-2.5">
                      <UserAvatar
                        name={member.displayName}
                        src={member.avatarUrl}
                        className="size-7 bg-primary-soft text-tiny text-primary"
                      />
                      <span
                        className="font-medium text-text truncate block min-w-0"
                        title={member.displayName}
                      >
                        {member.displayName}
                      </span>
                    </DataTableCell>
                    <DataTableCell className="truncate text-text-muted">
                      <span title={member.email}>{member.email}</span>
                    </DataTableCell>
                    <DataTableCell
                      align="right"
                      className="text-tiny text-text-muted whitespace-nowrap"
                    >
                      {t('classes.joinedAt', { date: joinedDate })}
                    </DataTableCell>
                  </div>
                );
              })}
            </div>
          </DataTableContainer>
        </div>
      ) : null}
    </div>
  );
}

function TeacherRow({ teacher }: { teacher: AdminTeacherItem }) {
  const { t } = useTranslation('admin');
  const [expanded, setExpanded] = useState(false);

  return (
    <li className="flex flex-col border-b border-border py-3 last:border-b-0 lg:px-3 transition-colors duration-fast hover:bg-primary-soft/50">
      <div style={tableCols(TEACHER_GRID)} className={cn(TABLE_ROW_CLASS, 'relative')}>
        {/* Cột 1: Thông tin Giáo viên */}
        <DataTableCell phone={ROW_LEAD} className="flex items-center gap-3">
          <UserAvatar
            name={teacher.displayName}
            src={teacher.avatarUrl}
            className="size-11 bg-primary-soft text-body font-bold text-primary"
          />
          <div className="flex flex-col min-w-0">
            <span
              className="font-semibold text-text text-body truncate block"
              title={teacher.displayName}
            >
              {teacher.displayName}
            </span>
            <span
              className="relative z-1 block w-fit max-w-full truncate text-small text-text-muted"
              title={teacher.email}
            >
              {teacher.email}
            </span>
          </div>
        </DataTableCell>

        {/* Cột 2: Số lớp học */}
        <DataTableCell align="center" phone={{ span: 6 }} className="text-small whitespace-nowrap">
          <span className="rounded-sm bg-primary-soft/60 px-2.5 py-1 text-tiny font-medium text-primary tabular-nums inline-block">
            {t('classes.classesCount', { count: teacher.classCount })}
          </span>
        </DataTableCell>

        {/* Cột 3: Tổng học sinh */}
        <DataTableCell
          align="center"
          phone={{ span: 6, end: true }}
          className="text-small whitespace-nowrap"
        >
          <span className="rounded-full border border-border bg-bg px-2.5 py-1 text-tiny font-medium text-text-muted tabular-nums inline-block">
            {t('classes.membersCount', { count: teacher.totalStudents })}
          </span>
        </DataTableCell>

        {teacher.classes.length > 0 ? (
          <RowExpander
            label={t('classes.viewClasses', { name: teacher.displayName })}
            expanded={expanded}
            onToggle={() => setExpanded((prev) => !prev)}
          />
        ) : null}
      </div>

      {/* Danh sách lớp học dạng bảng con khi bấm mở rộng */}
      {expanded ? (
        <div className="mt-3 flex flex-col gap-3 lg:mt-4 lg:rounded-lg lg:border lg:border-border lg:bg-surface lg:p-3.5">
          <DataTableContainer minWidth={840}>
            <DataTableHeader
              gridTemplateColumns={CLASS_GRID}
              className="static"
              columns={[
                { label: t('classes.thClassName') },
                { label: t('classes.thJoinCode') },
                { label: t('classes.thMembers'), align: 'center' },
                { label: t('classes.thAssignments'), align: 'center' },
                { label: t('classes.thStatus'), align: 'center' },
                { label: <span className="sr-only">{t('classes.thAction')}</span> },
              ]}
            />
            <div className="flex flex-col gap-2 pt-2">
              {teacher.classes.map((c) => (
                <TeacherClassRow key={c.id} item={c} />
              ))}
            </div>
          </DataTableContainer>
        </div>
      ) : null}
    </li>
  );
}

function UnassignedStudentRow({
  student,
  onLockClick,
  onUnlockSuccess,
}: {
  student: AdminUnassignedStudent;
  onLockClick: (student: AdminUnassignedStudent) => void;
  onUnlockSuccess: () => void;
}) {
  const { t, i18n } = useTranslation('admin');
  const queryClient = useQueryClient();
  const isLocked = Boolean(student.lockedAt);
  const [assigning, setAssigning] = useState(false);

  const createdDate = formatDate(student.createdAt, i18n.language as Locale);

  const unlock = useMutation({
    mutationFn: () => unlockUser(student.id),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: adminKeys.classesOverview }),
        queryClient.invalidateQueries({ queryKey: adminKeys.users }),
        queryClient.invalidateQueries({ queryKey: adminKeys.stats }),
      ]);
      toast.success(t('unlocked', { email: student.email }));
      onUnlockSuccess();
    },
    onError: (error) => toast.error(formErrorMessage(error)),
  });

  return (
    <DataTableRow gridTemplateColumns={UNASSIGNED_GRID} className="relative">
      {/* Cột 1: Học sinh (Avatar + Tên) */}
      <DataTableCell className="flex items-center gap-3">
        <UserAvatar
          name={student.displayName}
          src={student.avatarUrl}
          className={cn(
            'size-11',
            isLocked ? 'bg-danger-soft text-danger' : 'bg-primary-soft text-primary',
          )}
        />
        <span
          className="font-semibold text-text text-body truncate block min-w-0"
          title={student.displayName}
        >
          {student.displayName}
        </span>
      </DataTableCell>

      {/* Cột 2: Email */}
      <DataTableCell phone={{ span: 8 }} className="text-small text-text-muted">
        <span className="truncate block" title={student.email}>
          {student.email}
        </span>
      </DataTableCell>

      {/* Cột 3: Ngày đăng ký */}
      <DataTableCell
        phone={{ span: 4, end: true }}
        className="text-small text-text-muted tabular-nums whitespace-nowrap"
      >
        {createdDate}
      </DataTableCell>

      {/* Cột 4: Trạng thái (đồng bộ phong cách với trang Người dùng) */}
      <DataTableCell phone={{ span: 5 }} className="flex flex-col gap-0.5">
        <span
          className={cn(
            'inline-flex items-center gap-1.5 rounded-sm px-2 py-0.5 text-tiny font-medium w-fit whitespace-nowrap',
            isLocked ? 'bg-danger-soft text-danger' : 'bg-success-soft text-success',
          )}
        >
          <span aria-hidden className="size-1.5 rounded-full bg-current" />
          {isLocked ? t('locked') : t('active')}
        </span>
        {isLocked && student.lockReason ? (
          <span
            className="block max-w-xs truncate text-tiny text-danger max-lg:whitespace-normal"
            title={student.lockReason}
          >
            {t('lockedReason', { reason: student.lockReason })}
          </span>
        ) : null}
      </DataTableCell>

      {/* Cột 5: xếp lớp là việc chính của bảng này nên có chữ, khoá chỉ hiện biểu tượng. */}
      <DataTableCell align="right" phone={{ span: 7, end: true }} className="items-center gap-1">
        <Button
          variant="secondary"
          className="gap-1.5 px-3.5 text-small whitespace-nowrap"
          aria-label={t('assignClass.label', { name: student.displayName })}
          onClick={() => setAssigning(true)}
        >
          <UserPlus aria-hidden className="size-4 shrink-0 text-primary" />
          {t('assignClass.button')}
        </Button>
        <Button
          variant="ghost"
          size="icon"
          loading={unlock.isPending}
          aria-label={t(isLocked ? 'users.unlockOf' : 'users.lockOf', { email: student.email })}
          title={t(isLocked ? 'unlock' : 'lock.submit')}
          onClick={() => (isLocked ? unlock.mutate() : onLockClick(student))}
        >
          {isLocked ? (
            <Unlock aria-hidden className="size-5 text-success" />
          ) : (
            <Lock aria-hidden className="size-5 text-text-muted" />
          )}
        </Button>
      </DataTableCell>
      <AssignClassDialog student={student} open={assigning} onOpenChange={setAssigning} />
    </DataTableRow>
  );
}

export function AdminClassesLoading() {
  const { t } = useTranslation('admin');
  return (
    <LoadingState label={t('classes.loading')}>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-20 w-full" />
      </div>
      <Skeleton className="mt-4 h-64 w-full" />
    </LoadingState>
  );
}

export function AdminClasses() {
  const { t } = useTranslation('admin');

  // Bộ lọc bảng Giáo viên
  const [teacherFilter, setTeacherFilter] = useState('');
  const [teacherStatusTab, setTeacherStatusTab] = useState<TeacherFilterTab>('all');
  const [teacherSort, setTeacherSort] = useState<TeacherSortOption>('name_asc');
  const [teacherPage, setTeacherPage] = useState(1);

  // Bộ lọc bảng Học sinh chưa có lớp
  const [unassignedFilter, setUnassignedFilter] = useState('');
  const [unassignedStatus, setUnassignedStatus] = useState<UnassignedStatusTab>('all');
  const [unassignedSort, setUnassignedSort] = useState<UnassignedSortOption>('newest');
  const [unassignedPage, setUnassignedPage] = useState(1);

  const [lockTarget, setLockTarget] = useState<AdminUnassignedStudent | null>(null);

  const overview = useQuery({
    queryKey: adminKeys.classesOverview,
    queryFn: getAdminClassesOverview,
  });

  if (overview.isError && overview.error instanceof HttpError && overview.error.status === 403) {
    return <EmptyState title={t('users.forbidden')} description={t('users.forbiddenHint')} />;
  }

  if (overview.isPending) {
    return <AdminClassesLoading />;
  }

  if (overview.isError) {
    return (
      <ErrorState
        title={t('classes.failed')}
        description={t('checkNetwork')}
        onRetry={() => void overview.refetch()}
      />
    );
  }

  const data = overview.data;
  const teachers = data.teachers ?? [];

  // Lọc và sắp xếp danh sách giáo viên
  const qTeacher = normalizeSearch(teacherFilter);
  const filteredTeachers = teachers
    .filter((teacher) => {
      // Lọc theo tab trạng thái lớp
      if (teacherStatusTab === 'has_classes' && teacher.classCount === 0) return false;
      if (teacherStatusTab === 'no_classes' && teacher.classCount > 0) return false;

      // Tìm kiếm từ khoá ngập khung
      if (!qTeacher) return true;
      const matchTeacher =
        normalizeSearch(teacher.displayName).includes(qTeacher) ||
        normalizeSearch(teacher.email).includes(qTeacher);
      const matchClasses = teacher.classes.some(
        (c) =>
          normalizeSearch(c.name).includes(qTeacher) ||
          normalizeSearch(c.joinCode).includes(qTeacher) ||
          c.members.some(
            (m) =>
              normalizeSearch(m.displayName).includes(qTeacher) ||
              normalizeSearch(m.email).includes(qTeacher),
          ),
      );
      return matchTeacher || matchClasses;
    })
    .sort((a, b) => {
      if (teacherSort === 'most_classes') return b.classCount - a.classCount;
      if (teacherSort === 'most_students') return b.totalStudents - a.totalStudents;
      if (teacherSort === 'newest')
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      return a.displayName.localeCompare(b.displayName, 'vi');
    });

  const teacherPageCount = Math.max(1, Math.ceil(filteredTeachers.length / TEACHERS_PAGE_SIZE));
  const currentTeacherPage = Math.min(teacherPage, teacherPageCount);
  const pagedTeachers = filteredTeachers.slice(
    (currentTeacherPage - 1) * TEACHERS_PAGE_SIZE,
    currentTeacherPage * TEACHERS_PAGE_SIZE,
  );

  // Lọc và sắp xếp danh sách học sinh chưa có lớp
  const qUnassigned = normalizeSearch(unassignedFilter);
  const filteredUnassigned = data.unassignedStudents
    .filter((student) => {
      // Lọc theo tab trạng thái
      if (unassignedStatus === 'active' && student.lockedAt) return false;
      if (unassignedStatus === 'locked' && !student.lockedAt) return false;

      // Tìm kiếm từ khoá ngập khung
      if (!qUnassigned) return true;
      return (
        normalizeSearch(student.displayName).includes(qUnassigned) ||
        normalizeSearch(student.email).includes(qUnassigned)
      );
    })
    .sort((a, b) => {
      if (unassignedSort === 'oldest')
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      if (unassignedSort === 'name_asc') return a.displayName.localeCompare(b.displayName, 'vi');
      if (unassignedSort === 'email_asc') return a.email.localeCompare(b.email);
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

  const unassignedPageCount = Math.max(
    1,
    Math.ceil(filteredUnassigned.length / UNASSIGNED_PAGE_SIZE),
  );
  const currentUnassignedPage = Math.min(unassignedPage, unassignedPageCount);
  const pagedUnassigned = filteredUnassigned.slice(
    (currentUnassignedPage - 1) * UNASSIGNED_PAGE_SIZE,
    currentUnassignedPage * UNASSIGNED_PAGE_SIZE,
  );

  return (
    <div className="flex flex-col gap-6">
      {/* 3 Thẻ thống kê tổng quan */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-3">
        <StatTile
          label={t('classes.totalClasses')}
          value={data.totalClasses}
          icon={School}
          colorClass="text-primary"
          bgClass="bg-primary-soft"
        />
        <StatTile
          label={t('classes.totalStudentsInClasses')}
          value={data.totalStudentsInClasses}
          icon={UserCheck}
          colorClass="text-success"
          bgClass="bg-success-soft"
        />
        <StatTile
          label={t('classes.totalUnassignedStudents')}
          value={data.totalUnassignedStudents}
          icon={UserMinus}
          colorClass="text-danger"
          bgClass="bg-danger-soft"
        />
      </div>

      {/* Bảng danh sách giáo viên & lớp học */}
      <ListPanel
        title={t('classes.byTeacherTitle')}
        count={teachers.length}
        toolbar={
          <ListToolbar
            tabs={(['all', 'has_classes', 'no_classes'] as const).map((tab) => ({
              key: tab,
              label: t(`classes.teacherFilterStatus.${tab}`),
              current: teacherStatusTab === tab,
              onSelect: () => {
                setTeacherStatusTab(tab);
                setTeacherPage(1);
              },
            }))}
            search={{
              label: t('classes.searchTeacherPlaceholder'),
              value: teacherFilter,
              onSearch: (value) => {
                setTeacherFilter(value);
                setTeacherPage(1);
              },
            }}
            filters={
              <ListFilter wide>
                <Select
                  aria-label={t('classes.teacherSort')}
                  value={teacherSort}
                  onChange={(e) => setTeacherSort(e.target.value as TeacherSortOption)}
                >
                  <option value="name_asc">{t('classes.teacherSorts.name_asc')}</option>
                  <option value="most_classes">{t('classes.teacherSorts.most_classes')}</option>
                  <option value="most_students">{t('classes.teacherSorts.most_students')}</option>
                  <option value="newest">{t('classes.teacherSorts.newest')}</option>
                </Select>
              </ListFilter>
            }
          />
        }
        footer={
          <ListPager
            page={currentTeacherPage}
            pageSize={TEACHERS_PAGE_SIZE}
            total={filteredTeachers.length}
            onPageChange={setTeacherPage}
          />
        }
      >
        {filteredTeachers.length === 0 ? (
          teacherFilter || teacherStatusTab !== 'all' ? (
            <ListNoMatch
              text={t('classes.noTeacherMatch')}
              onClear={() => {
                setTeacherFilter('');
                setTeacherStatusTab('all');
                setTeacherPage(1);
              }}
            />
          ) : (
            <EmptyState
              title={t('classes.emptyTeachersTitle')}
              description={t('classes.emptyTeachersDesc')}
            />
          )
        ) : (
          <DataTableContainer minWidth={710}>
            <DataTableHeader
              gridTemplateColumns={TEACHER_GRID}
              columns={[
                { label: t('classes.thTeacher') },
                { label: t('classes.thClassesCount'), align: 'center' },
                { label: t('classes.thStudentsCount'), align: 'center' },
                { label: <span className="sr-only">{t('classes.thAction')}</span> },
              ]}
            />
            <ul aria-label={t('classes.byTeacherTitle')} className="flex flex-col">
              {pagedTeachers.map((teacher) => (
                <TeacherRow key={teacher.id} teacher={teacher} />
              ))}
            </ul>
          </DataTableContainer>
        )}
      </ListPanel>

      {/* Bảng danh sách học sinh chưa có lớp học */}
      <ListPanel
        title={t('classes.unassignedTitle')}
        count={data.unassignedStudents.length}
        toolbar={
          <ListToolbar
            tabs={(['all', 'active', 'locked'] as const).map((tab) => ({
              key: tab,
              label: t(`classes.status.${tab}`),
              current: unassignedStatus === tab,
              onSelect: () => {
                setUnassignedStatus(tab);
                setUnassignedPage(1);
              },
            }))}
            search={{
              label: t('classes.searchUnassignedPlaceholder'),
              value: unassignedFilter,
              onSearch: (value) => {
                setUnassignedFilter(value);
                setUnassignedPage(1);
              },
            }}
            filters={
              <ListFilter wide>
                <Select
                  aria-label={t('classes.unassignedSort')}
                  value={unassignedSort}
                  onChange={(e) => setUnassignedSort(e.target.value as UnassignedSortOption)}
                >
                  <option value="newest">{t('classes.unassignedSorts.newest')}</option>
                  <option value="oldest">{t('classes.unassignedSorts.oldest')}</option>
                  <option value="name_asc">{t('classes.unassignedSorts.name_asc')}</option>
                  <option value="email_asc">{t('classes.unassignedSorts.email_asc')}</option>
                </Select>
              </ListFilter>
            }
          />
        }
        footer={
          <ListPager
            page={currentUnassignedPage}
            pageSize={UNASSIGNED_PAGE_SIZE}
            total={filteredUnassigned.length}
            onPageChange={setUnassignedPage}
          />
        }
      >
        {filteredUnassigned.length === 0 ? (
          unassignedFilter || unassignedStatus !== 'all' ? (
            <ListNoMatch
              text={t('classes.noUnassignedMatch')}
              onClear={() => {
                setUnassignedFilter('');
                setUnassignedStatus('all');
                setUnassignedPage(1);
              }}
            />
          ) : (
            <EmptyState
              title={t('classes.emptyUnassignedTitle')}
              description={t('classes.emptyUnassignedDesc')}
            />
          )
        ) : (
          <DataTableContainer minWidth={940}>
            <DataTableHeader
              gridTemplateColumns={UNASSIGNED_GRID}
              columns={[
                { label: t('classes.thStudent') },
                { label: t('classes.thEmail') },
                { label: t('classes.thRegisteredAt') },
                { label: t('classes.thStatus') },
                { label: <span className="sr-only">{t('classes.thAction')}</span> },
              ]}
            />
            <ul aria-label={t('classes.unassignedTitle')} className="flex flex-col">
              {pagedUnassigned.map((student) => (
                <UnassignedStudentRow
                  key={student.id}
                  student={student}
                  onLockClick={(s) => setLockTarget(s)}
                  onUnlockSuccess={() => void overview.refetch()}
                />
              ))}
            </ul>
          </DataTableContainer>
        )}
      </ListPanel>

      {/* Dialog khoá tài khoản học sinh */}
      {lockTarget ? (
        <LockDialog
          user={{
            id: lockTarget.id,
            email: lockTarget.email,
            displayName: lockTarget.displayName,
          }}
          open={Boolean(lockTarget)}
          defaultReason={t('classes.lockReasonDefault')}
          onOpenChange={(open) => {
            if (!open) setLockTarget(null);
          }}
          onSuccess={() => {
            setLockTarget(null);
            void overview.refetch();
          }}
        />
      ) : null}
    </div>
  );
}
