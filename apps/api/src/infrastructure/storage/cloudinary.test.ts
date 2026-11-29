import { describe, expect, it } from 'vitest';
import { CloudinaryStorage, signCloudinaryParams } from './object-storage';

describe('signCloudinaryParams', () => {
  it('khớp ví dụ trong tài liệu của Cloudinary', () => {
    const signature = signCloudinaryParams(
      {
        timestamp: '1315060510',
        public_id: 'sample_image',
        eager: 'w_400,h_300,c_pad|w_260,h_200,c_crop',
      },
      'abcd',
    );
    expect(signature).toBe('bfd09f95f331f558cbd1320e67aa8d488770583e');
  });
});

describe('CloudinaryStorage', () => {
  it('ký đủ tham số, bỏ đuôi tệp ở public_id và trả địa chỉ WebP', () => {
    const storage = new CloudinaryStorage(
      { cloudName: 'demo', apiKey: 'key', apiSecret: 'secret' },
      () => new Date(1_000_000_000_000),
    );
    const upload = storage.presignPut({
      key: 'cards/u1/abc.png',
      contentType: 'image/png',
      size: 10,
      expiresInSeconds: 300,
    });
    const { api_key, signature, ...signed } = upload.fields;

    expect(api_key).toBe('key');
    expect(signed).toEqual({
      allowed_formats: 'png,jpg,webp',
      format: 'webp',
      public_id: 'cards/u1/abc',
      timestamp: '1000000000',
      transformation: 'c_limit,h_1280,w_1280',
    });
    expect(signature).toBe(signCloudinaryParams(signed, 'secret'));
    expect(upload.publicUrl).toBe('https://res.cloudinary.com/demo/image/upload/cards/u1/abc.webp');
  });
});
