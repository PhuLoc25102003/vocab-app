'use client';

import { useId, type ComponentProps, type ReactNode } from 'react';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { translateValidation } from '@/lib/validation-message';

interface FieldText {
  label: string;
  hint?: string;
  error?: string;
  /** Hiện dấu sao đỏ sau nhãn và báo cho trình đọc màn hình. */
  required?: boolean;
}

interface ControlProps {
  id: string;
  required: boolean | undefined;
  'aria-invalid': true | undefined;
  'aria-describedby': string | undefined;
}

interface FieldShellProps extends FieldText {
  children: (control: ControlProps) => ReactNode;
}

function FieldShell({ label, hint, error: rawError, required, children }: FieldShellProps) {
  const id = useId();
  // Lỗi từ Zod của shared hoặc `details` của API là khoá dịch.
  const error = translateValidation(rawError);
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;

  return (
    <div className="flex flex-col gap-1">
      <div className="flex gap-1 text-small font-medium">
        <label htmlFor={id}>{label}</label>
        {required ? (
          <span aria-hidden className="text-danger">
            *
          </span>
        ) : null}
      </div>
      {children({
        id,
        required,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': [hintId, errorId].filter(Boolean).join(' ') || undefined,
      })}
      {hint ? (
        <p id={hintId} className="text-small text-text-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="text-small text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

interface FormFieldProps extends FieldText, ComponentProps<typeof Input> {
  /** Nút nằm trong ô nhập, đặt `absolute` ở mép phải. */
  trailing?: ReactNode;
}

export function FormField({
  label,
  hint,
  error,
  required,
  trailing,
  ...inputProps
}: FormFieldProps) {
  return (
    <FieldShell label={label} hint={hint} error={error} required={required}>
      {(control) => (
        <div className="relative">
          <Input {...control} {...inputProps} />
          {trailing}
        </div>
      )}
    </FieldShell>
  );
}

export function TextareaField({
  label,
  hint,
  error,
  required,
  ...props
}: FieldText & ComponentProps<typeof Textarea>) {
  return (
    <FieldShell label={label} hint={hint} error={error} required={required}>
      {(control) => <Textarea {...control} {...props} />}
    </FieldShell>
  );
}

export function SelectField({
  label,
  hint,
  error,
  required,
  ...props
}: FieldText & ComponentProps<typeof Select>) {
  return (
    <FieldShell label={label} hint={hint} error={error} required={required}>
      {(control) => <Select {...control} {...props} />}
    </FieldShell>
  );
}
