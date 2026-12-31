import {
  IMAGE_CONTENT_TYPES,
  IMAGE_MAX_BYTES,
  imageSearchResponseSchema,
  presignedUploadSchema,
  uploadConfigSchema,
  type ImageContentType,
  type ImageSearchResultItem,
  type UploadConfig,
} from '@vocab/shared';
import { compressImage } from '@/lib/compress-image';
import { http } from '@/lib/http';

export const uploadKeys = {
  config: ['uploads', 'config'] as const,
};

export async function getUploadConfig(): Promise<UploadConfig> {
  const { data } = await http<{ data: unknown }>('/uploads/config');
  return uploadConfigSchema.parse(data);
}

/** Ảnh chọn từ máy lớn hơn mức này thì báo ngay, không cố thu nhỏ. */
export const IMAGE_INPUT_MAX_BYTES = 15 * 1024 * 1024;

/** Ảnh vẫn lớn hơn giới hạn của kho sau khi đã thu nhỏ. */
export class ImageTooLargeError extends Error {}

/** Loại ảnh không nhận, hoặc quá lớn để thu nhỏ; `null` là dùng được. */
export function checkImageFile(file: File): 'image.type' | 'image.tooLarge' | null {
  if (!(IMAGE_CONTENT_TYPES as readonly string[]).includes(file.type)) return 'image.type';
  if (file.size > IMAGE_INPUT_MAX_BYTES) return 'image.tooLarge';
  return null;
}

/**
 * Thu nhỏ ảnh, xin tham số tải lên đã ký rồi gửi ảnh thẳng tới Cloudinary,
 * trả địa chỉ công khai để lưu vào thẻ hoặc ảnh bìa.
 */
export async function uploadCardImage(original: File): Promise<string> {
  const file = await compressImage(original);
  if (file.size > IMAGE_MAX_BYTES) throw new ImageTooLargeError();
  const { data } = await http<{ data: unknown }>('/uploads/presign', {
    method: 'POST',
    body: JSON.stringify({ contentType: file.type as ImageContentType, size: file.size }),
  });
  const upload = presignedUploadSchema.parse(data);
  const form = new FormData();
  for (const [name, value] of Object.entries(upload.fields)) form.append(name, value);
  form.append('file', file);
  const response = await fetch(upload.uploadUrl, { method: 'POST', body: form });
  if (!response.ok) {
    throw new Error(`Tải ảnh lên thất bại (${response.status})`);
  }
  return upload.publicUrl;
}

/** Tìm ảnh trực tuyến theo từ khoá qua Unsplash hoặc Pixabay. */
export async function searchImages(query: string): Promise<ImageSearchResultItem[]> {
  const { data } = await http<{ data: unknown }>(
    `/uploads/search-images?query=${encodeURIComponent(query)}`,
  );
  return imageSearchResponseSchema.parse({ data }).data;
}
