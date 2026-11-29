'use client';

import { useQuery } from '@tanstack/react-query';
import { IMAGE_CONTENT_TYPES, type Account, type AuthUser } from '@vocab/shared';
import { Camera, Trash2 } from 'lucide-react';
import { useRef, useState, type ChangeEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { UserAvatar } from '@/components/common/user-avatar';
import { Button } from '@/components/ui/button';
import { formErrorMessage } from '@/lib/form-errors';
import { HttpError } from '@/lib/http';
import {
  checkImageFile,
  getUploadConfig,
  ImageTooLargeError,
  uploadCardImage,
  uploadKeys,
} from '@/lib/uploads';
import { changeAvatar } from '../api';

interface AvatarEditorProps {
  account: Account;
  /** Gọi sau khi lưu xong để cập nhật phiên và trang tài khoản. */
  onSaved: (user: AuthUser, hasCustomAvatar: boolean) => void;
}

/**
 * Ảnh đại diện ở thẻ hồ sơ: tải ảnh từ máy hoặc gỡ ảnh tự tải để quay về ảnh Google.
 * Kho ảnh chưa bật thì chỉ hiện ảnh.
 */
export function AvatarEditor({ account, onSaved }: AvatarEditorProps) {
  const { t } = useTranslation('account');
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<'upload' | 'remove' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const uploads = useQuery({
    queryKey: uploadKeys.config,
    queryFn: getUploadConfig,
    staleTime: 5 * 60_000,
  });
  const canUpload = uploads.data?.images === true;
  const hasCustom = account.hasCustomAvatar === true;
  const usingGoogle = !hasCustom && Boolean(account.avatarUrl);

  const save = async (url: string | null) => {
    const { user } = await changeAvatar(url);
    onSaved(user, url !== null);
    toast.success(t(url ? 'avatar.saved' : 'avatar.removed'));
  };

  const onFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const problem = checkImageFile(file);
    setError(problem && t(problem, { ns: 'sets' }));
    if (problem) return;
    setBusy('upload');
    try {
      await save(await uploadCardImage(file));
    } catch (failure) {
      setError(
        failure instanceof ImageTooLargeError
          ? t('image.tooLarge', { ns: 'sets' })
          : failure instanceof HttpError
            ? formErrorMessage(failure)
            : t('avatar.failed'),
      );
    } finally {
      setBusy(null);
    }
  };

  const remove = async () => {
    setError(null);
    setBusy('remove');
    try {
      await save(null);
    } catch (failure) {
      setError(formErrorMessage(failure));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="flex flex-col items-center gap-2">
      <UserAvatar name={account.displayName} src={account.avatarUrl} className="size-20 text-h2" />
      {usingGoogle ? <p className="text-tiny text-text-muted">{t('avatar.fromGoogle')}</p> : null}
      {canUpload ? (
        <div className="flex flex-wrap justify-center gap-2">
          <Button
            type="button"
            variant="secondary"
            loading={busy === 'upload'}
            disabled={busy !== null}
            onClick={() => inputRef.current?.click()}
          >
            <Camera aria-hidden className="size-4 text-primary" />
            {t(busy === 'upload' ? 'avatar.uploading' : 'avatar.change')}
          </Button>
          {hasCustom ? (
            <Button
              type="button"
              variant="secondary"
              loading={busy === 'remove'}
              disabled={busy !== null}
              className="text-danger hover:bg-danger-soft hover:text-danger"
              onClick={() => void remove()}
            >
              <Trash2 aria-hidden className="size-4" />
              {t('avatar.remove')}
            </Button>
          ) : null}
          <input
            ref={inputRef}
            type="file"
            accept={IMAGE_CONTENT_TYPES.join(',')}
            className="sr-only"
            tabIndex={-1}
            aria-hidden
            onChange={(event) => void onFile(event)}
          />
        </div>
      ) : null}
      {error ? (
        <p role="alert" className="text-small text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
