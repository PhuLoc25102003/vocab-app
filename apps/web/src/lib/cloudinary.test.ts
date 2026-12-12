import { describe, expect, it } from 'vitest';
import { buildImageSrcSet, optimizeImageUrl } from './cloudinary';

describe('cloudinary image helpers', () => {
  const sample = 'https://res.cloudinary.com/demo/image/upload/v123/vocab/apple.jpg';

  it('chèn f_auto,q_auto,w_<width>,c_limit cho URL Cloudinary', () => {
    expect(optimizeImageUrl(sample, 320)).toBe(
      'https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_320,c_limit/v123/vocab/apple.jpg',
    );
  });

  it('giữ nguyên URL không phải Cloudinary hoặc đã tối ưu sẵn', () => {
    const external = 'https://images.unsplash.com/photo-123';
    expect(optimizeImageUrl(external, 640)).toBe(external);
    const already = optimizeImageUrl(sample, 640);
    expect(optimizeImageUrl(already, 320)).toBe(already);
  });

  it('sinh srcSet đa kích thước cho Cloudinary và trả undefined cho nguồn ngoài', () => {
    expect(buildImageSrcSet(sample, [320, 640])).toContain(
      'w_320,c_limit/v123/vocab/apple.jpg 320w',
    );
    expect(buildImageSrcSet(sample, [320, 640])).toContain(
      'w_640,c_limit/v123/vocab/apple.jpg 640w',
    );
    expect(buildImageSrcSet('https://example.com/a.jpg')).toBeUndefined();
  });
});
