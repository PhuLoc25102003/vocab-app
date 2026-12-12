const CLOUDINARY_HOST = 'https://res.cloudinary.com/';
const CLOUDINARY_UPLOAD = '/image/upload/';

/**
 * Tự động chèn nén định dạng hiện đại (AVIF/WebP) và giới hạn chiều rộng cho ảnh Cloudinary.
 * Giữ nguyên URL nếu ảnh không thuộc Cloudinary hoặc đã có tham số tối ưu sẵn.
 */
export function optimizeImageUrl(src: string, width = 640): string {
  if (!src.startsWith(CLOUDINARY_HOST)) return src;
  const markerIndex = src.indexOf(CLOUDINARY_UPLOAD);
  if (markerIndex === -1) return src;
  const afterUpload = src.slice(markerIndex + CLOUDINARY_UPLOAD.length);
  if (afterUpload.includes('f_auto') || afterUpload.includes('q_auto')) return src;
  return `${src.slice(0, markerIndex + CLOUDINARY_UPLOAD.length)}f_auto,q_auto,w_${width},c_limit/${afterUpload}`;
}

/** Tạo chuỗi `srcSet` theo các mốc chiều rộng cho ảnh Cloudinary; ảnh nguồn khác trả `undefined`. */
export function buildImageSrcSet(
  src: string,
  widths: readonly number[] = [320, 640, 960],
): string | undefined {
  if (!src.startsWith(CLOUDINARY_HOST)) return undefined;
  const markerIndex = src.indexOf(CLOUDINARY_UPLOAD);
  if (markerIndex === -1) return undefined;
  const afterUpload = src.slice(markerIndex + CLOUDINARY_UPLOAD.length);
  if (afterUpload.includes('f_auto') || afterUpload.includes('q_auto')) return undefined;
  return widths.map((w) => `${optimizeImageUrl(src, w)} ${w}w`).join(', ');
}
