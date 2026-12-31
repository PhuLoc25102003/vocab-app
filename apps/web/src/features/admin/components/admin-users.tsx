'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ADMIN_USER_SORTS,
  adminUserQuerySchema,
  roleSchema,
  type AdminUser,
  type AdminUserList,
  type AdminUserSort,
  type Role,
} from '@vocab/shared';
import { type Route } from 'next';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { UserAvatar } from '@/components/common/user-avatar';
import {
  BookOpen,
  Crown,
  GraduationCap,
  Lock,
  ShieldCheck,
  Trash2,
  Unlock,
  User,
} from 'lucide-react';
import {
  DataTableCell,
  DataTableContainer,
  DataTableHeader,
  DataTableRow,
  phoneCell,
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
import {
  afterMenuCloses,
  MenuItem,
  MenuLabel,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
} from '@/components/ui/menu';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { formErrorMessage } from '@/lib/form-errors';
import { HttpError } from '@/lib/http';
import { subscribeRealtime } from '@/lib/realtime';
import { cn } from '@/lib/utils';
import {
  adminKeys,
  ADMIN_USERS_PAGE_SIZE,
  listAdminUsers,
  unlockUser,
  type AdminUsersView,
} from '../api';
import { LockDialog } from './lock-dialog';
import { ROW_LEAD, RowMenu } from './row-actions';
import { DeleteUserDialog, RoleChangeDialog } from './user-action-dialogs';
import { UserActivityDialog, useTimeAgo, type ActivityTab } from './user-activity-dialog';

const STATUS_TABS = [undefined, 'online', 'active', 'locked'] as const;

const isSort = (value: string | null): value is AdminUserSort =>
  ADMIN_USER_SORTS.some((sort) => sort === value);

function usersHref(view: AdminUsersView): Route {
  const params = new URLSearchParams();
  if (view.q) params.set('q', view.q);
  if (view.role) params.set('role', view.role);
  if (view.status) params.set('status', view.status);
  if (view.sort !== '-createdAt') params.set('sort', view.sort);
  if (view.page > 1) params.set('page', String(view.page));
  const query = params.toString();
  return (query ? `/admin/users?${query}` : '/admin/users') as Route;
}

/** Đọc bộ lọc từ URL; giá trị sai thì bỏ qua, không báo lỗi. */
function readView(params: URLSearchParams): AdminUsersView {
  const { shape } = adminUserQuerySchema;
  const q = shape.q.safeParse(params.get('q') ?? undefined);
  const role = shape.role.safeParse(params.get('role') ?? undefined);
  const status = shape.status.safeParse(params.get('status') ?? undefined);
  const page = shape.page.safeParse(params.get('page') ?? undefined);
  const sort = params.get('sort');
  return {
    q: q.success ? (q.data ?? '') : '',
    role: role.success ? role.data : undefined,
    status: status.success ? status.data : undefined,
    sort: isSort(sort) ? sort : '-createdAt',
    page: page.success ? page.data : 1,
  };
}

const USER_GRID =
  'minmax(200px, 1.4fr) minmax(140px, 1fr) minmax(130px, 0.9fr) minmax(110px, 0.8fr) 44px';

function RoleBadge({ role }: { role: Role }) {
  const { t } = useTranslation('admin');
  if (role === 'ADMIN') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-sm bg-primary-soft px-2.5 py-1 text-tiny font-medium text-primary whitespace-nowrap w-fit">
        <ShieldCheck aria-hidden className="size-3.5 shrink-0" />
        {t(`roles.${role}`)}
      </span>
    );
  }
  if (role === 'TEACHER') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-success-soft px-2.5 py-1 text-tiny font-medium text-success whitespace-nowrap w-fit">
        <GraduationCap aria-hidden className="size-3.5 shrink-0" />
        {t(`roles.${role}`)}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-bg px-2.5 py-1 text-tiny font-medium text-text-muted whitespace-nowrap w-fit">
      <User aria-hidden className="size-3.5 shrink-0" />
      {t(`roles.${role}`)}
    </span>
  );
}

function UserRow({ user }: { user: AdminUser }) {
  const { t } = useTranslation('admin');
  const queryClient = useQueryClient();
  const [locking, setLocking] = useState(false);
  const [activityTab, setActivityTab] = useState<ActivityTab | null>(null);
  const ago = useTimeAgo();
  const unlock = useMutation({
    mutationFn: () => unlockUser(user.id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: adminKeys.users });
      toast.success(t('unlocked', { email: user.email }));
    },
    onError: (error) => toast.error(formErrorMessage(error)),
  });
  // Vai trò đang chờ xác nhận; đổi chỉ gửi đi sau khi bấm xác nhận trong hộp thoại.
  const [pendingRole, setPendingRole] = useState<Role | null>(null);
  const [deleting, setDeleting] = useState(false);
  const locked = user.lockedAt !== null;

  const presence = user.isOnline
    ? t('users.online')
    : user.lastActiveAt
      ? t('users.offlineAgo', { ago: ago(user.lastActiveAt) })
      : t('users.offline');

  return (
    <DataTableRow gridTemplateColumns={USER_GRID} className="relative">
      {/* Cột 1: Người dùng (Avatar + Tên + Email + Chỉ báo online) */}
      <DataTableCell phone={ROW_LEAD} className="flex items-center gap-3">
        <div className="relative shrink-0">
          <UserAvatar
            name={user.displayName}
            src={user.avatarUrl}
            className={cn(
              'size-10',
              locked ? 'bg-danger-soft text-danger' : 'bg-primary-soft text-primary',
            )}
          />
          <span
            aria-hidden
            title={presence}
            className={cn(
              'absolute bottom-0 right-0 size-3 rounded-full border-2 border-surface',
              user.isOnline ? 'bg-success' : 'bg-border/90',
            )}
          />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <p className="font-semibold text-text truncate block" title={user.displayName}>
            {user.displayName}
          </p>
          <p className="text-small text-text-muted truncate block" title={user.email}>
            {user.email}
          </p>
        </div>
      </DataTableCell>

      {/* Cột 2: Trạng thái (Hoạt động/Khoá + Online/Offline). Điện thoại tách ra: online nằm bên
          phải vai trò, bị khoá thì thêm một hàng lý do, đang hoạt động thì không cần nhắc. */}
      <DataTableCell className="flex flex-col gap-1 max-lg:contents">
        <div className="flex flex-wrap items-center gap-1.5 max-lg:contents">
          <span
            className={cn(
              'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-tiny font-medium w-fit whitespace-nowrap',
              locked && !user.lockReason ? phoneCell({ last: true }) : 'max-lg:hidden',
              locked ? 'bg-danger-soft text-danger' : 'border border-border bg-bg text-text',
            )}
          >
            <span aria-hidden className="size-1.5 rounded-full bg-current" />
            {locked ? t('locked') : t('active')}
          </span>
          <button
            type="button"
            onClick={() => setActivityTab('activity')}
            aria-label={`${presence}. ${t('users.openActivity', { name: user.displayName })}`}
            className={cn(
              'glass-button-ghost relative inline-flex w-fit cursor-pointer items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-tiny font-medium',
              'after:absolute after:-inset-x-1 after:-inset-y-3 after:content-[""]',
              phoneCell({ span: 7, end: true, last: true }),
              // Chưa online thì không có nền, bù phần đệm để chữ chạm mép phải như các dòng khác.
              !user.isOnline && 'max-lg:-mr-2',
              user.isOnline ? 'bg-success-soft text-success' : 'text-text-muted hover:text-text',
            )}
          >
            <span
              aria-hidden
              className={cn(
                'size-1.5 rounded-full',
                user.isOnline ? 'bg-success' : 'bg-text-muted/60',
              )}
            />
            {presence}
          </button>
        </div>
        {locked && user.lockReason ? (
          <span
            className={cn(
              'block truncate text-tiny text-danger max-lg:order-2 max-lg:whitespace-normal',
              phoneCell(),
            )}
            title={user.lockReason}
          >
            {t('lockedReason', { reason: user.lockReason })}
          </span>
        ) : null}
      </DataTableCell>

      {/* Cột 3: Bộ từ học gần đây. Điện thoại xem trong hộp thoại hoạt động, mở từ nút online. */}
      <DataTableCell className="max-lg:hidden">
        {user.recentSets && user.recentSets.length > 0 ? (
          <button
            type="button"
            onClick={() => setActivityTab('sets')}
            className="glass-button-ghost relative inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1 text-tiny font-medium text-primary after:absolute after:-inset-y-2 after:inset-x-0"
            title={t('users.recentSetsCount', { count: user.recentSets.length })}
          >
            <BookOpen aria-hidden className="size-3.5 shrink-0" />
            <span className="truncate">
              {t('users.recentSetsCount', { count: user.recentSets.length })}
            </span>
          </button>
        ) : (
          <span className="text-tiny text-text-muted px-2 py-1 block">—</span>
        )}
      </DataTableCell>

      {/* Cột 4: Vai trò (Badge trực quan) */}
      <DataTableCell phone={{ span: 5 }} className="flex flex-wrap items-center gap-1.5">
        <span className={cn('contents', user.isSuperAdmin && 'max-lg:hidden')}>
          <RoleBadge role={user.role} />
        </span>
        {user.isSuperAdmin ? (
          <span
            className="inline-flex items-center gap-1 rounded-full bg-highlight px-2 py-0.5 text-tiny font-semibold text-highlight-fg"
            title={t('superAdminHint')}
          >
            <Crown aria-hidden className="size-3.5 shrink-0" />
            {t('superAdmin')}
          </span>
        ) : null}
      </DataTableCell>

      {/* Cột 5: đổi vai trò, khoá, xoá gộp trong một menu. Super admin không có thao tác. */}
      {user.isSuperAdmin ? null : (
        <RowMenu label={t('users.actionsOf', { email: user.email })} busy={unlock.isPending}>
          <MenuLabel>{t('users.changeRole')}</MenuLabel>
          <MenuRadioGroup
            value={user.role}
            onValueChange={(value) => {
              const role = roleSchema.safeParse(value);
              if (role.success && role.data !== user.role) {
                afterMenuCloses(() => setPendingRole(role.data))();
              }
            }}
          >
            {roleSchema.options.map((role) => (
              <MenuRadioItem key={role} value={role}>
                {t(`roles.${role}`)}
              </MenuRadioItem>
            ))}
          </MenuRadioGroup>
          <MenuSeparator />
          {user.role === 'ADMIN' ? null : locked ? (
            <MenuItem onSelect={() => unlock.mutate()}>
              <Unlock aria-hidden className="size-5 text-success" />
              {t('unlock')}
            </MenuItem>
          ) : (
            <MenuItem onSelect={afterMenuCloses(() => setLocking(true))}>
              <Lock aria-hidden className="size-5 text-text-muted" />
              {t('lock.submit')}
            </MenuItem>
          )}
          <MenuItem danger onSelect={afterMenuCloses(() => setDeleting(true))}>
            <Trash2 aria-hidden className="size-5" />
            {t('remove.submit')}
          </MenuItem>
        </RowMenu>
      )}
      <UserActivityDialog user={user} tab={activityTab} onTabChange={setActivityTab} />
      <LockDialog user={user} open={locking && !locked} onOpenChange={setLocking} />
      <RoleChangeDialog user={user} role={pendingRole} onClose={() => setPendingRole(null)} />
      <DeleteUserDialog
        key={deleting ? 'open' : 'closed'}
        user={user}
        open={deleting}
        onOpenChange={setDeleting}
      />
    </DataTableRow>
  );
}

export function AdminUsersLoading() {
  const { t } = useTranslation('admin');
  return (
    <LoadingState label={t('users.loading')}>
      {Array.from({ length: 4 }, (_, index) => (
        <Skeleton key={index} className="h-16 w-full" />
      ))}
    </LoadingState>
  );
}

/** Vị trí `status` trong `adminKeys.userList`. */
const USERS_KEY_STATUS = 5;

/** Cập nhật online, offline trong danh sách ngay khi server báo qua WebSocket. */
function useLivePresence() {
  const queryClient = useQueryClient();
  useEffect(
    () =>
      subscribeRealtime((event) => {
        if (event.type !== 'presence') return;
        queryClient.setQueriesData<AdminUserList>({ queryKey: adminKeys.users }, (list) =>
          list
            ? {
                ...list,
                data: list.data.map((user) =>
                  user.id === event.userId
                    ? {
                        ...user,
                        isOnline: event.online && user.lockedAt === null,
                        lastActiveAt: event.lastActiveAt
                          ? new Date(event.lastActiveAt)
                          : user.lastActiveAt,
                      }
                    : user,
                ),
              }
            : list,
        );
        // Lọc "Online" thì người vừa vào phải thêm vào danh sách, người vừa thoát phải bỏ ra,
        // nên tải lại các trang đang lọc theo trạng thái thay vì chỉ sửa dòng có sẵn.
        void queryClient.invalidateQueries({
          queryKey: adminKeys.users,
          predicate: ({ queryKey }) => queryKey[USERS_KEY_STATUS] === 'online',
        });
      }),
    [queryClient],
  );
}

export function AdminUsers() {
  const { t } = useTranslation('admin');
  const router = useRouter();
  const searchParams = useSearchParams();
  const view = readView(new URLSearchParams(searchParams.toString()));
  const go = (patch: Partial<AdminUsersView>) =>
    router.push(usersHref({ ...view, page: 1, ...patch }), { scroll: false });
  const users = useQuery({
    queryKey: adminKeys.userList(view),
    queryFn: () => listAdminUsers(view),
    placeholderData: keepPreviousData,
  });
  useLivePresence();

  if (users.isError && users.error instanceof HttpError && users.error.status === 403) {
    return <EmptyState title={t('users.forbidden')} description={t('users.forbiddenHint')} />;
  }

  const filtered = Boolean(view.q || view.role || view.status);
  let body;
  if (users.isPending) {
    body = <AdminUsersLoading />;
  } else if (users.isError) {
    body = (
      <ErrorState
        title={t('users.failed')}
        description={t('checkNetwork')}
        onRetry={() => void users.refetch()}
      />
    );
  } else if (users.data.data.length === 0) {
    body = filtered ? (
      <ListNoMatch
        text={view.q ? t('users.noMatch', { q: view.q }) : t('users.noFilterMatch')}
        clearHref={usersHref({ q: '', sort: view.sort, page: 1 })}
      />
    ) : (
      <EmptyState title={t('users.notFound')} description={t('users.empty')} />
    );
  } else {
    body = (
      <DataTableContainer minWidth={980}>
        <DataTableHeader
          gridTemplateColumns={USER_GRID}
          columns={[
            { label: t('users.thUser') },
            { label: t('users.thStatus') },
            { label: t('users.thRecentSets') },
            { label: t('users.thRole') },
            { label: <span className="sr-only">{t('users.thAction')}</span> },
          ]}
        />
        <ul aria-label={t('users.list')} className="flex flex-col">
          {users.data.data.map((user) => (
            <UserRow key={user.id} user={user} />
          ))}
        </ul>
      </DataTableContainer>
    );
  }

  return (
    <ListPanel
      title={t('users.list')}
      count={users.data?.meta.total}
      busy={users.isPlaceholderData}
      toolbar={
        <ListToolbar
          tabs={STATUS_TABS.map((status) => ({
            label: t(`users.status.${status ?? 'all'}`),
            href: usersHref({ ...view, status, page: 1 }),
            current: view.status === status,
          }))}
          search={{ label: t('users.search'), value: view.q, onSearch: (q) => go({ q }) }}
          filters={
            <>
              <ListFilter>
                <Select
                  aria-label={t('users.roleFilter')}
                  value={view.role ?? ''}
                  onChange={(event) => {
                    const role = roleSchema.safeParse(event.target.value);
                    go({ role: role.success ? role.data : undefined });
                  }}
                >
                  <option value="">{t('users.allRoles')}</option>
                  {roleSchema.options.map((role) => (
                    <option key={role} value={role}>
                      {t(`roles.${role}`)}
                    </option>
                  ))}
                </Select>
              </ListFilter>
              <ListFilter>
                <Select
                  aria-label={t('users.sort')}
                  value={view.sort}
                  onChange={(event) => {
                    if (isSort(event.target.value)) go({ sort: event.target.value });
                  }}
                >
                  {ADMIN_USER_SORTS.map((sort) => (
                    <option key={sort} value={sort}>
                      {t(`users.sorts.${sort}`)}
                    </option>
                  ))}
                </Select>
              </ListFilter>
            </>
          }
        />
      }
      footer={
        users.data && users.data.meta.total > 0 ? (
          <ListPager
            page={users.data.meta.page}
            pageSize={ADMIN_USERS_PAGE_SIZE}
            total={users.data.meta.total}
            hrefFor={(page) => usersHref({ ...view, page })}
          />
        ) : null
      }
    >
      {body}
    </ListPanel>
  );
}
