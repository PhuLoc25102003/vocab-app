import { IMAGE_CONTENT_TYPES } from '@vocab/shared';
import { useCallback, useEffect, useRef, useState, type ChangeEvent, type RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { formErrorMessage } from '@/lib/form-errors';
import { HttpError } from '@/lib/http';
import { checkImageFile, ImageTooLargeError, uploadCardImage } from '@/lib/uploads';

/** Gắn thuộc tính này vào khung mà Ctrl+V bên trong thuộc về ô ảnh nằm trong khung đó. */
const PASTE_SCOPE = '[data-image-paste]';

interface UseImageUploadOptions {
  enabled: boolean;
  /** Phần tử bất kỳ của ô ảnh, dùng để tìm khung `data-image-paste` bao quanh. */
  fieldRef: RefObject<HTMLElement | null>;
  onChange: (url: string | null) => void;
}

/**
 * Đưa ảnh từ máy hoặc từ bộ nhớ tạm lên kho ảnh, dùng chung cho ảnh thẻ và ảnh bìa.
 * Ảnh cũ chỉ bị thay khi ảnh mới đã tải xong.
 */
export function useImageUpload({ enabled, fieldRef, onChange }: UseImageUploadOptions) {
  const { t } = useTranslation('sets');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Lượt tải mới nhất: ảnh của lượt cũ, hoặc của thẻ đã xoá, bị bỏ qua.
  const run = useRef(0);
  // Thẻ có thể đổi vị trí trong lúc tải, nên luôn gọi `onChange` mới nhất.
  const latestOnChange = useRef(onChange);
  useEffect(() => {
    latestOnChange.current = onChange;
  });

  const upload = useCallback(
    async (file: File) => {
      const current = ++run.current;
      const problem = checkImageFile(file);
      setError(problem && t(problem));
      setUploading(!problem);
      if (problem) return;
      try {
        const url = await uploadCardImage(file);
        if (current === run.current) latestOnChange.current(url);
      } catch (failure) {
        if (current !== run.current) return;
        setError(
          failure instanceof ImageTooLargeError
            ? t('image.tooLarge')
            : failure instanceof HttpError
              ? formErrorMessage(failure)
              : t('image.uploadFailed'),
        );
      } finally {
        if (current === run.current) setUploading(false);
      }
    },
    [t],
  );

  // Next giữ trang đã rời ở trạng thái ẩn: rời trang là huỷ lượt đang tải và tắt trạng thái chờ.
  useEffect(
    () => () => {
      run.current += 1;
      setUploading(false);
    },
    [],
  );

  /** Nhận ảnh từ sự kiện dán, trả `true` khi đã lấy ảnh. */
  const handlePaste = useCallback(
    (event: ClipboardEvent): boolean => {
      const data = event.clipboardData;
      // Word, Excel chép kèm cả ảnh lẫn chữ: có chữ thì để trình duyệt dán chữ như thường.
      if (!enabled || !data || data.getData('text/plain')) return false;
      const image = [...data.files].find((file) => file.type.startsWith('image/'));
      if (!image) return false;
      event.preventDefault();
      void upload(image);
      return true;
    },
    [enabled, upload],
  );

  useEffect(() => {
    const scope = fieldRef.current?.closest<HTMLElement>(PASTE_SCOPE);
    if (!enabled || !scope) return;
    scope.addEventListener('paste', handlePaste);
    return () => scope.removeEventListener('paste', handlePaste);
  }, [enabled, fieldRef, handlePaste]);

  /** Mục "Dán ảnh": trình duyệt có thể hỏi quyền ở lần đầu. */
  const pasteFromClipboard = async () => {
    setError(null);
    try {
      for (const item of await navigator.clipboard.read()) {
        const type = IMAGE_CONTENT_TYPES.find((accepted) => item.types.includes(accepted));
        if (type) {
          const blob = await item.getType(type);
          await upload(new File([blob], 'clipboard', { type }));
          return;
        }
      }
      setError(t('image.clipboardEmpty'));
    } catch {
      setError(t('image.clipboardBlocked'));
    }
  };

  /** Chọn ảnh có sẵn địa chỉ hoặc gỡ ảnh, bỏ lượt đang tải nếu có. */
  const choose = (url: string | null) => {
    run.current += 1;
    setUploading(false);
    setError(null);
    onChange(url);
  };

  const onFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) void upload(file);
  };

  const canPaste =
    enabled && typeof navigator !== 'undefined' && typeof navigator.clipboard?.read === 'function';

  return { uploading, error, canPaste, choose, onFileChange, pasteFromClipboard, handlePaste };
}
