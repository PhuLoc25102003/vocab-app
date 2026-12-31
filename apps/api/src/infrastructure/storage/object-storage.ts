import { createHash } from 'node:crypto';

export interface PresignPutInput {
  key: string;
  contentType: string;
  size: number;
  expiresInSeconds: number;
}

/** Trình duyệt `POST` form gồm `fields` đã ký và `file` tới `uploadUrl`. */
export interface PresignedUpload {
  uploadUrl: string;
  fields: Record<string, string>;
  publicUrl: string;
}

/** Cổng tới kho ảnh. Bản dùng được chọn trong `StorageModule` theo biến môi trường. */
export abstract class ObjectStorage {
  abstract presignPut(input: PresignPutInput): PresignedUpload;
  /** Địa chỉ công khai gốc, dùng để kiểm tra ảnh của thẻ có thuộc kho của app. */
  abstract readonly publicBaseUrl: string;
}

/** Token DI, giá trị là `ObjectStorage` hoặc `null` khi chưa cấu hình Cloudinary. */
export const OBJECT_STORAGE = Symbol('OBJECT_STORAGE');

export interface CloudinaryConfig {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
}

/** Cạnh dài tối đa của ảnh lưu trên Cloudinary; ảnh lớn hơn bị thu nhỏ ngay lúc tải lên. */
const CLOUDINARY_MAX_SIDE = 1280;

/** Địa chỉ công khai gốc của ảnh trên Cloudinary. */
export const cloudinaryBaseUrl = (cloudName: string) =>
  `https://res.cloudinary.com/${cloudName}/image/upload`;

/**
 * Chữ ký của Cloudinary: SHA-1 của các tham số xếp theo tên, nối `a=1&b=2`, rồi nối API secret.
 * https://cloudinary.com/documentation/authentication_signatures
 */
export function signCloudinaryParams(params: Record<string, string>, apiSecret: string): string {
  const payload = Object.keys(params)
    .sort()
    .map((name) => `${name}=${params[name]}`)
    .join('&');
  return createHash('sha1').update(`${payload}${apiSecret}`).digest('hex');
}

/**
 * Cloudinary gói Free, không cần thẻ thanh toán. Trình duyệt `POST` ảnh thẳng tới Cloudinary
 * bằng tham số API đã ký; ảnh được đổi sang WebP và thu nhỏ ngay lúc lưu.
 */
export class CloudinaryStorage extends ObjectStorage {
  readonly publicBaseUrl: string;

  constructor(
    private readonly config: CloudinaryConfig,
    private readonly now: () => Date = () => new Date(),
  ) {
    super();
    this.publicBaseUrl = cloudinaryBaseUrl(config.cloudName);
  }

  presignPut({ key }: PresignPutInput): PresignedUpload {
    // Bỏ đuôi tệp: Cloudinary tự thêm theo `format`.
    const publicId = key.replace(/\.[a-z]+$/, '');
    const params = {
      allowed_formats: 'png,jpg,webp',
      format: 'webp',
      public_id: publicId,
      timestamp: String(Math.floor(this.now().getTime() / 1000)),
      transformation: `c_limit,h_${CLOUDINARY_MAX_SIDE},w_${CLOUDINARY_MAX_SIDE}`,
    };
    return {
      uploadUrl: `https://api.cloudinary.com/v1_1/${this.config.cloudName}/image/upload`,
      fields: {
        ...params,
        api_key: this.config.apiKey,
        signature: signCloudinaryParams(params, this.config.apiSecret),
      },
      publicUrl: `${this.publicBaseUrl}/${publicId}.webp`,
    };
  }
}
