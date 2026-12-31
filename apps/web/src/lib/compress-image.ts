import { IMAGE_CONTENT_TYPES, IMAGE_MAX_BYTES } from '@vocab/shared';

/** Cạnh dài tối đa sau khi thu nhỏ, đủ nét cho thẻ và ảnh bìa. */
const MAX_SIDE = 1280;
const QUALITY = 0.85;

/**
 * Thu nhỏ và nén ảnh ngay trên trình duyệt trước khi tải lên, để ảnh chụp từ điện thoại
 * (thường 3–5 MB) vẫn dưới giới hạn 1 MB và tải lên nhanh. Trình duyệt không hỗ trợ
 * hoặc ảnh đã đủ nhỏ thì giữ nguyên tệp.
 */
export async function compressImage(file: File): Promise<File> {
  if (typeof createImageBitmap !== 'function') return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size <= IMAGE_MAX_BYTES) {
      bitmap.close();
      return file;
    }
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    // Safari cũ không xuất được WebP thì trả PNG; khi đó dùng JPEG cho nhẹ.
    const blob =
      (await toBlob(canvas, 'image/webp')) ?? (await toBlob(canvas, 'image/jpeg')) ?? null;
    if (!blob || blob.size >= file.size) return file;
    const extension = blob.type === 'image/webp' ? 'webp' : 'jpg';
    return new File([blob], file.name.replace(/\.[^.]*$/, '') + `.${extension}`, {
      type: blob.type,
    });
  } catch {
    return file;
  }
}

function toBlob(canvas: HTMLCanvasElement, type: string): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob(
      (blob) =>
        resolve(
          blob && blob.type === type && (IMAGE_CONTENT_TYPES as readonly string[]).includes(type)
            ? blob
            : null,
        ),
      type,
      QUALITY,
    );
  });
}
