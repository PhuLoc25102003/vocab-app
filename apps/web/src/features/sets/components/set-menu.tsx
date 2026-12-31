'use client';

import type { Route } from 'next';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { Visibility } from '@vocab/shared';
import {
  Copy,
  FileUp,
  FolderInput,
  Globe,
  GraduationCap,
  Link2,
  Lock,
  MoreHorizontal,
  Pencil,
  Trash2,
  type LucideIcon,
} from 'lucide-react';
import { Fragment, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/common/confirm-dialog';
import { Button } from '@/components/ui/button';
import {
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
} from '@/components/ui/context-menu';
import {
  afterMenuCloses,
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from '@/components/ui/menu';
import { formErrorMessage } from '@/lib/form-errors';
import { cn } from '@/lib/utils';
import { useDeleteSet, useDuplicateSet } from '../hooks/use-set';
import { MoveToFolderDialog, type SetFolderOption } from './move-to-folder-dialog';
import { useToggleVisibility } from './use-toggle-visibility';

/** Nhóm cách nhau bằng đường kẻ: học và quản lý, chia sẻ, rồi thao tác nguy hiểm ở cuối. */
export type SetMenuGroup = 'main' | 'share' | 'danger';
const GROUPS: readonly SetMenuGroup[] = ['main', 'share', 'danger'];

export interface SetMenuItem {
  key: string;
  label: string;
  icon: LucideIcon;
  group: SetMenuGroup;
  href?: Route;
  onSelect?: () => void;
  disabled?: boolean;
  danger?: boolean;
}

interface MenuSet {
  id: string;
  title: string;
  visibility: Visibility;
  folderId?: string | null;
}

export interface SetMenuOptions {
  set: MenuSet;
  /** Chủ bộ thấy thao tác quản lý, người khác chỉ thấy thao tác của người xem. */
  owner: boolean;
  /** Trang học của bộ, cũng là liên kết được sao chép. Mặc định `/sets/<id>`. */
  href?: Route;
  audience?: 'member' | 'guest';
  folders?: SetFolderOption[];
  onMoveToFolder?: (folderId: string | null) => void;
  movingFolder?: boolean;
  onDeleted?: () => void;
  /** Mục do tầng trang thêm, ví dụ Ẩn bộ từ của ADMIN. */
  extraItems?: SetMenuItem[];
  extraDialogs?: ReactNode;
  /** Bỏ những mục trang đã có nút riêng. */
  exclude?: readonly string[];
}

/**
 * Một danh sách thao tác cho mọi nơi hiện bộ từ: thẻ ở Bộ từ, thẻ ở Khám phá, menu chuột phải
 * và trang chi tiết. Chọn theo việc người xem có phải chủ bộ hay không, không theo trang.
 */
export function useSetMenu({
  set,
  owner,
  href = `/sets/${set.id}` as Route,
  audience = 'member',
  folders,
  onMoveToFolder,
  movingFolder,
  onDeleted,
  extraItems = [],
  extraDialogs,
  exclude = [],
}: SetMenuOptions) {
  const { t } = useTranslation('sets');
  const router = useRouter();
  const deleteSet = useDeleteSet(set.id);
  const duplicateSet = useDuplicateSet(set.id);
  const visibility = useToggleVisibility(set);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [movingOpen, setMovingOpen] = useState(false);
  const canMove = Boolean(owner && onMoveToFolder && folders?.length);

  const copyLink = () => {
    navigator.clipboard
      .writeText(`${window.location.origin}${href}`)
      .then(() => toast.success(t('actions.linkCopied')))
      .catch(() => undefined);
  };

  const duplicate = () => {
    if (audience === 'guest') {
      router.push('/login' as Route);
      return;
    }
    duplicateSet.mutate(undefined, {
      onSuccess: (copy) => {
        toast.success(t('actions.copied'));
        router.push(`/sets/${copy.id}` as Route);
      },
      onError: (error) => toast.error(formErrorMessage(error)),
    });
  };

  const confirmDelete = () => {
    setDeleteError(null);
    deleteSet.mutate(undefined, {
      onSuccess: () => {
        setConfirmingDelete(false);
        toast.success(t('actions.deleted'));
        onDeleted?.();
      },
      onError: (reason) => setDeleteError(formErrorMessage(reason)),
    });
  };

  const study: SetMenuItem = {
    key: 'study',
    label: t(audience === 'guest' ? 'grid.guestLabel' : 'actions.startStudy'),
    icon: GraduationCap,
    group: 'main',
    href,
  };
  const link: SetMenuItem = {
    key: 'copyLink',
    label: t('actions.copyLink'),
    icon: Link2,
    group: 'share',
    onSelect: copyLink,
  };
  const goingPrivate = visibility.nextVisibility === 'PRIVATE';

  const items: SetMenuItem[] = owner
    ? [
        study,
        {
          key: 'edit',
          label: t('actions.edit'),
          icon: Pencil,
          group: 'main',
          href: `/sets/${set.id}/edit` as Route,
        },
        {
          key: 'importMore',
          label: t('actions.importMore'),
          icon: FileUp,
          group: 'main',
          href: `/sets/import?setId=${set.id}` as Route,
        },
        ...(canMove
          ? [
              {
                key: 'moveToFolder',
                label: t('folders.moveTo'),
                icon: FolderInput,
                group: 'main' as const,
                disabled: movingFolder,
                onSelect: afterMenuCloses(() => setMovingOpen(true)),
              },
            ]
          : []),
        link,
        {
          key: 'duplicate',
          label: t('actions.duplicate'),
          icon: Copy,
          group: 'share',
          disabled: duplicateSet.isPending,
          onSelect: duplicate,
        },
        ...(visibility.available
          ? [
              {
                key: 'visibility',
                label: t(goingPrivate ? 'actions.makePrivate' : 'actions.makePublic'),
                icon: goingPrivate ? Lock : Globe,
                group: 'share' as const,
                disabled: visibility.isPending,
                onSelect: visibility.toggle,
              },
            ]
          : []),
        {
          key: 'delete',
          label: t('actions.delete'),
          icon: Trash2,
          group: 'danger',
          danger: true,
          onSelect: afterMenuCloses(() => {
            setDeleteError(null);
            setConfirmingDelete(true);
          }),
        },
      ]
    : [
        study,
        {
          key: 'copyToLibrary',
          label: t('actions.copyToLibrary'),
          icon: Copy,
          group: 'main',
          disabled: duplicateSet.isPending,
          onSelect: duplicate,
        },
        link,
      ];

  const dialogs = (
    <>
      {extraDialogs}
      {owner ? (
        <ConfirmDialog
          open={confirmingDelete}
          onOpenChange={setConfirmingDelete}
          title={t('actions.deleteTitle', { title: set.title })}
          description={t('actions.deleteDescription')}
          confirmLabel={t('actions.delete')}
          pending={deleteSet.isPending}
          error={deleteError}
          onConfirm={confirmDelete}
        />
      ) : null}
      {canMove && onMoveToFolder && folders ? (
        <MoveToFolderDialog
          open={movingOpen}
          onOpenChange={setMovingOpen}
          setTitle={set.title}
          folders={folders}
          currentFolderId={set.folderId ?? null}
          movingFolder={movingFolder}
          onMoveToFolder={onMoveToFolder}
        />
      ) : null}
    </>
  );

  return {
    items: [...items, ...extraItems].filter((item) => !exclude.includes(item.key)),
    dialogs,
    duplicate,
    duplicating: duplicateSet.isPending,
  };
}

function byGroup(items: SetMenuItem[]) {
  return GROUPS.map((group) => items.filter((item) => item.group === group)).filter(
    (list) => list.length > 0,
  );
}

function ItemBody({ item }: { item: SetMenuItem }) {
  const Icon = item.icon;
  return (
    <>
      <Icon aria-hidden className="size-4" />
      <span>{item.label}</span>
    </>
  );
}

/** Nút ba chấm, tối ưu cho chạm trên điện thoại. */
export function SetMenuDropdown({
  items,
  trigger = 'card',
}: {
  items: SetMenuItem[];
  /** `card` cho thẻ, `header` cho đầu trang chi tiết. */
  trigger?: 'card' | 'header';
}) {
  const only = items.length === 1 ? items[0] : undefined;
  if (only) {
    // Một thao tác thì hiện thẳng, không giấu sau nút ba chấm.
    const Icon = only.icon;
    const icon = <Icon aria-hidden className="size-5" />;
    return (
      <Button
        asChild={Boolean(only.href)}
        variant={trigger === 'header' ? 'secondary' : 'ghost'}
        size="icon"
        disabled={only.disabled}
        aria-label={only.label}
        title={only.label}
        className="shrink-0"
        onClick={only.onSelect}
      >
        {only.href ? <Link href={only.href}>{icon}</Link> : icon}
      </Button>
    );
  }
  return (
    <Menu>
      <MoreTrigger trigger={trigger} />
      <SetMenuContent items={items} />
    </Menu>
  );
}

function MoreTrigger({ trigger }: { trigger: 'card' | 'header' }) {
  const { t } = useTranslation('sets');
  return (
    <MenuTrigger asChild>
      <Button
        variant={trigger === 'header' ? 'secondary' : 'ghost'}
        size="icon"
        aria-label={t('actions.more')}
        className={cn(
          'size-11 shrink-0',
          trigger === 'card' &&
            'text-text-muted transition-colors duration-fast ease-standard hover:bg-surface hover:text-primary',
        )}
      >
        <MoreHorizontal aria-hidden className="size-5" />
      </Button>
    </MenuTrigger>
  );
}

function SetMenuContent({ items }: { items: SetMenuItem[] }) {
  return (
    <MenuContent>
      {byGroup(items).map((group, index) => (
        <Fragment key={group[0]?.group}>
          {index > 0 ? <MenuSeparator /> : null}
          {group.map((item) =>
            item.href ? (
              <MenuItem key={item.key} asChild danger={item.danger}>
                <Link href={item.href}>
                  <ItemBody item={item} />
                </Link>
              </MenuItem>
            ) : (
              <MenuItem
                key={item.key}
                danger={item.danger}
                disabled={item.disabled}
                onSelect={item.onSelect}
              >
                <ItemBody item={item} />
              </MenuItem>
            ),
          )}
        </Fragment>
      ))}
    </MenuContent>
  );
}

/** Menu chuột phải, cùng danh sách với nút ba chấm. */
export function SetMenuContextContent({ items }: { items: SetMenuItem[] }) {
  return (
    <ContextMenuContent>
      {byGroup(items).map((group, index) => (
        <Fragment key={group[0]?.group}>
          {index > 0 ? <ContextMenuSeparator /> : null}
          {group.map((item) =>
            item.href ? (
              <ContextMenuItem key={item.key} asChild danger={item.danger}>
                <Link href={item.href}>
                  <ItemBody item={item} />
                </Link>
              </ContextMenuItem>
            ) : (
              <ContextMenuItem
                key={item.key}
                danger={item.danger}
                disabled={item.disabled}
                onSelect={item.onSelect}
              >
                <ItemBody item={item} />
              </ContextMenuItem>
            ),
          )}
        </Fragment>
      ))}
    </ContextMenuContent>
  );
}

/**
 * Menu của một thẻ bộ từ: nút ba chấm hoặc menu chuột phải. Một trang có hàng chục thẻ nên danh sách
 * mục, các mutation và hộp thoại chỉ dựng khi menu mở lần đầu, sau đó giữ lại vì hộp thoại mở sau
 * khi menu đã đóng. Menu chuột phải do `SetCardShell` dựng muộn theo cách tương tự.
 */
export function SetCardMenu({
  variant,
  ...options
}: SetMenuOptions & { variant: 'dropdown' | 'context' }) {
  const [opened, setOpened] = useState(false);
  if (variant === 'context') return <SetCardMenuBody variant="context" {...options} />;
  return (
    <Menu onOpenChange={(open) => open && setOpened(true)}>
      <MoreTrigger trigger="card" />
      {opened ? <SetCardMenuBody variant="dropdown" {...options} /> : null}
    </Menu>
  );
}

function SetCardMenuBody({
  variant,
  ...options
}: SetMenuOptions & { variant: 'dropdown' | 'context' }) {
  const { items, dialogs } = useSetMenu(options);
  return (
    <>
      {variant === 'context' ? (
        <SetMenuContextContent items={items} />
      ) : (
        <SetMenuContent items={items} />
      )}
      {dialogs}
    </>
  );
}

/**
 * Đầu trang chi tiết: một nút chính và nút ba chấm với cùng danh sách như trên thẻ.
 * Trang đã có nút Bắt đầu học và ô chọn thư mục nên menu bỏ hai mục đó.
 */
export function SetDetailActions(options: Omit<SetMenuOptions, 'exclude' | 'href'>) {
  const { t } = useTranslation('sets');
  const router = useRouter();
  const { items, dialogs, duplicate, duplicating } = useSetMenu({
    onDeleted: () => router.push('/sets' as Route),
    ...options,
    exclude: ['study', 'edit', 'copyToLibrary', 'moveToFolder'],
  });
  const buttonClass = 'flex-1 justify-center gap-1.5 whitespace-nowrap sm:flex-none';

  return (
    <div className="flex w-full items-center gap-2 sm:w-auto">
      {options.owner ? (
        <Button asChild variant="secondary" className={buttonClass}>
          <Link href={`/sets/${options.set.id}/edit` as Route}>
            <Pencil aria-hidden className="size-4 shrink-0" />
            {t('actions.edit')}
          </Link>
        </Button>
      ) : (
        <Button
          variant="secondary"
          loading={duplicating}
          onClick={duplicate}
          className={buttonClass}
        >
          <Copy aria-hidden className="size-4 shrink-0" />
          {t('actions.copyToLibrary')}
        </Button>
      )}
      <SetMenuDropdown items={items} trigger="header" />
      {dialogs}
    </div>
  );
}
