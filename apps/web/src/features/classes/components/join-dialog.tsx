'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ERROR_CODES,
  joinClassSchema,
  JOIN_CODE_LENGTH,
  readJoinCode,
  type JoinClassInput,
} from '@vocab/shared';
import { GraduationCap, Search } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { FormDialog } from '@/components/common/form-dialog';
import { FormField } from '@/components/common/form-field';
import { Button } from '@/components/ui/button';
import { formErrorMessage } from '@/lib/form-errors';
import { HttpError } from '@/lib/http';
import { classKeys, getClassInvite, joinClass } from '../api';

/**
 * Vào lớp bằng mã hoặc link mời. Gõ đủ mã thì hiện tên lớp và giáo viên để em biết mình vào đúng
 * chỗ. Không có mã thì sang tìm giáo viên để xin vào lớp.
 */
export function JoinDialog({
  open,
  initialCode = '',
  onOpenChange,
  onFindTeacher,
}: {
  open: boolean;
  initialCode?: string;
  onOpenChange: (open: boolean) => void;
  onFindTeacher: () => void;
}) {
  const { t } = useTranslation('classes');
  const queryClient = useQueryClient();
  const join = useMutation({ mutationFn: (dto: JoinClassInput) => joinClass(dto) });
  const form = useForm<{ joinCode: string }, unknown, JoinClassInput>({
    resolver: zodResolver(joinClassSchema),
    defaultValues: { joinCode: initialCode },
  });
  const typed = joinClassSchema.safeParse({
    joinCode: useWatch({ control: form.control, name: 'joinCode' }),
  });
  const code = typed.success ? typed.data.joinCode : '';
  const invite = useQuery({
    queryKey: classKeys.invite(code),
    queryFn: () => getClassInvite(code),
    enabled: open && code !== '',
    retry: false,
  });

  const close = (next: boolean) => {
    if (!next) {
      form.reset({ joinCode: '' });
      join.reset();
    }
    onOpenChange(next);
  };

  const submit = form.handleSubmit((dto) =>
    join.mutate(dto, {
      onSuccess: async (joined) => {
        await queryClient.invalidateQueries({ queryKey: classKeys.all });
        toast.success(t('student.joined', { name: joined.name }));
        close(false);
      },
      onError: (error) => {
        const message =
          error instanceof HttpError && error.code === ERROR_CODES.CLASS_NOT_FOUND
            ? t('student.codeNotFound')
            : formErrorMessage(error);
        form.setError('joinCode', { message });
      },
    }),
  );

  return (
    <FormDialog
      open={open}
      onOpenChange={close}
      title={t('student.joinTitle')}
      description={t('student.joinDescription', { length: JOIN_CODE_LENGTH })}
      submitLabel={t('student.join')}
      pending={join.isPending}
      onSubmit={(event) => void submit(event)}
    >
      <FormField
        label={t('student.code')}
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        className="font-mono tracking-[0.2em] uppercase"
        error={form.formState.errors.joinCode?.message}
        {...form.register('joinCode', { setValueAs: (value: string) => readJoinCode(value) })}
        onPaste={(event) => {
          const pasted = event.clipboardData.getData('text');
          const found = readJoinCode(pasted);
          if (found !== pasted) {
            event.preventDefault();
            form.setValue('joinCode', found, { shouldDirty: true });
          }
        }}
      />
      {invite.data ? (
        <p
          role="status"
          className="flex items-center gap-3 rounded-lg bg-primary-soft p-3 text-text"
        >
          <GraduationCap aria-hidden className="size-5 shrink-0 text-primary" />
          <span className="min-w-0 wrap-anywhere">
            {t('student.invitePreview', {
              name: invite.data.className,
              teacher: invite.data.teacherName,
            })}
          </span>
        </p>
      ) : null}
      <div className="flex flex-col items-start gap-1 border-t border-border pt-4">
        <p className="text-small text-text-muted">{t('student.noCode')}</p>
        <Button
          type="button"
          variant="secondary"
          onClick={() => {
            close(false);
            onFindTeacher();
          }}
        >
          <Search aria-hidden className="size-4" />
          {t('student.findTeacher')}
        </Button>
      </div>
    </FormDialog>
  );
}
