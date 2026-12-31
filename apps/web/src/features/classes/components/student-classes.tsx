'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ASSIGNMENT_GROUPS,
  type AssignmentGroup,
  assignmentGroupSchema,
  type JoinedClass,
  LIST_SEARCH_MAX_LENGTH,
  myAssignmentListQuerySchema,
  paginationSchema,
} from '@vocab/shared';
import { ClipboardCheck, LogIn, LogOut } from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/common/confirm-dialog';
import { EmptyState } from '@/components/common/empty-state';
import { ErrorState } from '@/components/common/error-state';
import { LoadingState } from '@/components/common/loading-state';
import { PageHeader } from '@/components/common/page-header';
import {
  ListFilter,
  ListNoMatch,
  ListPager,
  ListPanel,
  ListToolbar,
} from '@/components/common/list-panel';
import {
  DataTableContainer,
  DataTableHeader,
  DataTableRow,
  DataTableCell,
} from '@/components/common/data-table';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { formErrorMessage } from '@/lib/form-errors';
import {
  joinedClassOptionsQuery,
  classKeys,
  JOINED_PAGE_SIZE,
  leaveClass,
  listJoinedClasses,
  listMyAssignments,
  MY_ASSIGNMENTS_PAGE_SIZE,
  type MyAssignmentFilter,
} from '../api';
import { FindTeacherDialog } from './find-teacher-dialog';
import { JoinDialog } from './join-dialog';
import { MyJoinRequests } from './join-requests';
import { MyAssignmentTable } from './my-assignment-table';
import { useTranslation } from 'react-i18next';

type AssignmentSort = NonNullable<MyAssignmentFilter['sort']>;

const SORT_LABELS = {
  due: 'sort.due',
  '-createdAt': 'sort.created',
} as const satisfies Record<AssignmentSort, string>;

/** Bộ lọc của trang `/classes`, nằm trong URL để nút quay lại về đúng chỗ. */
interface ClassesView {
  group: AssignmentGroup;
  classId: string;
  q: string;
  sort: AssignmentSort;
  bpage: number;
  cq: string;
  cpage: number;
}

function readView(searchParams: { get: (key: string) => string | null }): ClassesView {
  const page = (key: string) =>
    paginationSchema.shape.page.catch(1).parse(searchParams.get(key) ?? undefined);
  const text = (key: string) => (searchParams.get(key) ?? '').slice(0, LIST_SEARCH_MAX_LENGTH);
  return {
    group: assignmentGroupSchema.catch('todo').parse(searchParams.get('group') ?? 'todo'),
    classId: text('class'),
    q: text('q'),
    sort: myAssignmentListQuerySchema.shape.sort.parse(searchParams.get('sort') ?? undefined),
    bpage: page('bpage'),
    cq: text('cq'),
    cpage: page('cpage'),
  };
}

function viewHref(view: ClassesView): Route {
  const params = new URLSearchParams();
  if (view.group !== 'todo') params.set('group', view.group);
  if (view.classId) params.set('class', view.classId);
  if (view.q) params.set('q', view.q);
  if (view.sort !== 'due') params.set('sort', view.sort);
  if (view.bpage > 1) params.set('bpage', String(view.bpage));
  if (view.cq) params.set('cq', view.cq);
  if (view.cpage > 1) params.set('cpage', String(view.cpage));
  const query = params.toString();
  return (query ? `/classes?${query}` : '/classes') as Route;
}

function MyAssignments({ view }: { view: ClassesView }) {
  const { t } = useTranslation('classes');
  const router = useRouter();
  const go = (patch: Partial<ClassesView>) =>
    router.push(viewHref({ ...view, bpage: 1, ...patch }), { scroll: false });
  const filter: MyAssignmentFilter = {
    group: view.group,
    classId: view.classId || undefined,
    q: view.q || undefined,
    sort: view.sort,
  };
  const assignments = useQuery({
    queryKey: classKeys.myAssignmentsQuery(view.bpage, filter),
    queryFn: () => listMyAssignments(view.bpage, filter),
    placeholderData: keepPreviousData,
  });
  const classes = useQuery(joinedClassOptionsQuery);
  const filtered = Boolean(view.classId || view.q);
  const counts = assignments.data?.counts;

  let body;
  if (assignments.isPending) {
    body = (
      <LoadingState label={t('student.loading')}>
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-16 w-full" />
      </LoadingState>
    );
  } else if (assignments.isError) {
    body = (
      <ErrorState
        title={t('student.failed')}
        description={t('checkNetwork')}
        onRetry={() => void assignments.refetch()}
      />
    );
  } else if (assignments.data.data.length === 0) {
    body = filtered ? (
      <ListNoMatch
        text={t('student.noMatch')}
        clearHref={viewHref({ ...view, classId: '', q: '', bpage: 1 })}
      />
    ) : (
      <EmptyState
        title={t(`student.empty.${view.group}.title`)}
        description={t(`student.empty.${view.group}.description`)}
      />
    );
  } else {
    body = (
      <MyAssignmentTable
        items={assignments.data.data}
        label={t('student.list', { group: t(`student.groups.${view.group}`) })}
      />
    );
  }

  return (
    <ListPanel
      title={t('student.title')}
      count={assignments.data?.meta.total}
      busy={assignments.isPlaceholderData}
      toolbar={
        <ListToolbar
          tabs={ASSIGNMENT_GROUPS.map((group) => ({
            label: t(`student.groups.${group}`),
            href: viewHref({ ...view, group, bpage: 1 }),
            current: view.group === group,
            count: counts?.[group],
          }))}
          search={{ label: t('searchSet'), value: view.q, onSearch: (q) => go({ q }) }}
          filters={
            <>
              <ListFilter wide>
                <Select
                  aria-label={t('student.filterClass')}
                  value={view.classId}
                  onChange={(event) => go({ classId: event.target.value })}
                >
                  <option value="">{t('student.allClasses')}</option>
                  {classes.data?.map((klass) => (
                    <option key={klass.id} value={klass.id}>
                      {klass.name}
                    </option>
                  ))}
                </Select>
              </ListFilter>
              <ListFilter>
                <Select
                  aria-label={t('student.sort')}
                  value={view.sort}
                  onChange={(event) => go({ sort: event.target.value as AssignmentSort })}
                >
                  {Object.entries(SORT_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {t(label)}
                    </option>
                  ))}
                </Select>
              </ListFilter>
            </>
          }
        />
      }
      footer={
        assignments.data && assignments.data.meta.total > 0 ? (
          <ListPager
            page={assignments.data.meta.page}
            pageSize={MY_ASSIGNMENTS_PAGE_SIZE}
            total={assignments.data.meta.total}
            hrefFor={(bpage) => viewHref({ ...view, bpage })}
          />
        ) : null
      }
    >
      {body}
    </ListPanel>
  );
}

const JOINED_CLASS_GRID = 'minmax(220px, 1.5fr) minmax(180px, 1fr) 120px';

function JoinedRow({ item }: { item: JoinedClass }) {
  const { t } = useTranslation('classes');
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const leave = useMutation({ mutationFn: () => leaveClass(item.id) });

  return (
    <DataTableRow as="li" gridTemplateColumns={JOINED_CLASS_GRID}>
      <DataTableCell className="flex min-w-0 flex-col">
        <span className="font-medium text-text truncate" title={item.name}>
          {item.name}
        </span>
        {item.description ? (
          <span className="line-clamp-1 text-small text-text-muted">{item.description}</span>
        ) : null}
      </DataTableCell>

      <DataTableCell phone={{ span: 7 }} className="text-small text-text-muted truncate">
        {t('student.teacher', { name: item.teacherName })}
      </DataTableCell>

      <DataTableCell align="right" phone={{ span: 5, end: true }}>
        <Button
          variant="ghost"
          aria-label={t('student.leaveLabel', { name: item.name })}
          onClick={() => setConfirming(true)}
        >
          <LogOut aria-hidden className="size-4" />
          {t('student.leave')}
        </Button>
      </DataTableCell>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={t('student.leaveTitle', { name: item.name })}
        description={t('student.leaveDescription')}
        confirmLabel={t('student.leave')}
        cancelLabel={t('student.stay')}
        pending={leave.isPending}
        error={leave.error ? formErrorMessage(leave.error) : null}
        onConfirm={() =>
          leave.mutate(undefined, {
            onSuccess: async () => {
              await queryClient.invalidateQueries({ queryKey: classKeys.all });
              setConfirming(false);
              toast.success(t('student.left', { name: item.name }));
            },
          })
        }
      />
    </DataTableRow>
  );
}

function JoinedClasses({ view }: { view: ClassesView }) {
  const { t } = useTranslation('classes');
  const router = useRouter();
  const joined = useQuery({
    queryKey: classKeys.joinedQuery(view.cpage, view.cq, JOINED_PAGE_SIZE),
    queryFn: () => listJoinedClasses(view.cpage, { q: view.cq || undefined }),
    placeholderData: keepPreviousData,
  });

  let body;
  if (joined.isPending) {
    body = (
      <LoadingState label={t('student.joinedLoading')}>
        <Skeleton className="h-16 w-full" />
      </LoadingState>
    );
  } else if (joined.isError) {
    body = (
      <ErrorState
        title={t('student.joinedFailed')}
        description={t('checkNetwork')}
        onRetry={() => void joined.refetch()}
      />
    );
  } else if (joined.data.data.length === 0) {
    body = view.cq ? (
      <ListNoMatch
        text={t('student.joinedNoMatch', { q: view.cq })}
        clearHref={viewHref({ ...view, cq: '', cpage: 1 })}
      />
    ) : (
      <EmptyState title={t('student.noClasses')} description={t('student.noClassesHint')} />
    );
  } else {
    body = (
      <DataTableContainer minWidth={590}>
        <DataTableHeader
          gridTemplateColumns={JOINED_CLASS_GRID}
          columns={[
            { label: t('student.colClass') },
            { label: t('student.colTeacher') },
            { label: t('student.colAction'), align: 'right' },
          ]}
        />
        <ul aria-label={t('student.joinedTitle')} className="flex flex-col">
          {joined.data.data.map((item) => (
            <JoinedRow key={item.id} item={item} />
          ))}
        </ul>
      </DataTableContainer>
    );
  }

  return (
    <ListPanel
      title={t('student.joinedTitle')}
      count={joined.data?.meta.total}
      busy={joined.isPlaceholderData}
      toolbar={
        <ListToolbar
          search={{
            label: t('teacher.search'),
            value: view.cq,
            onSearch: (cq) => router.push(viewHref({ ...view, cq, cpage: 1 }), { scroll: false }),
          }}
        />
      }
      footer={
        joined.data && joined.data.meta.total > 0 ? (
          <ListPager
            page={joined.data.meta.page}
            pageSize={JOINED_PAGE_SIZE}
            total={joined.data.meta.total}
            hrefFor={(cpage) => viewHref({ ...view, cpage })}
          />
        ) : null
      }
    >
      {body}
    </ListPanel>
  );
}

/**
 * `intro` là khung mời bật tài khoản giáo viên do trang truyền vào. Học sinh đã ở trong lớp không
 * thấy, trừ khi mở từ link dành cho giáo viên. `?join=1` mở sẵn ô nhập mã lớp, `?join=<mã>` (đến
 * từ link mời) điền sẵn mã. `quizResults` là các bài kiểm tra nhanh đã làm, thuộc feature quiz.
 */
export function StudentClasses({
  intro,
  quizResults,
}: { intro?: ReactNode; quizResults?: ReactNode } = {}) {
  const { t } = useTranslation('classes');
  const searchParams = useSearchParams();
  const router = useRouter();
  const joinParam = searchParams.get('join');
  const [joining, setJoining] = useState(Boolean(joinParam));
  const [finding, setFinding] = useState(false);
  const view = readView(searchParams);
  const classes = useQuery(joinedClassOptionsQuery);
  const showIntro = searchParams.get('teacher') === '1' || classes.data?.length === 0;
  return (
    <>
      <PageHeader
        title={t('page.title')}
        actions={
          <>
            <Button asChild variant="secondary">
              <Link href="/quiz">
                <ClipboardCheck aria-hidden className="size-4" />
                {t('student.quiz')}
              </Link>
            </Button>
            <Button onClick={() => setJoining(true)}>
              <LogIn aria-hidden className="size-4" />
              {t('student.joinTitle')}
            </Button>
          </>
        }
      />
      <JoinDialog
        open={joining}
        initialCode={joinParam && joinParam !== '1' ? joinParam : ''}
        onOpenChange={(open) => {
          setJoining(open);
          // Bỏ tham số để tải lại trang không mở hộp này lần nữa.
          if (!open && joinParam) router.replace('/classes');
        }}
        onFindTeacher={() => setFinding(true)}
      />
      <FindTeacherDialog open={finding} onOpenChange={setFinding} />
      <MyJoinRequests />
      {showIntro ? intro : null}
      <MyAssignments view={view} />
      {quizResults}
      <JoinedClasses view={view} />
    </>
  );
}
