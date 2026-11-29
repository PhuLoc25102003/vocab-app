import { afterEach, describe, expect, it, vi } from 'vitest';
import { http } from './http';
import { checkImageFile, uploadCardImage } from './uploads';

vi.mock('./http', () => ({ http: vi.fn() }));

const png = (bytes: number) => new File([new Uint8Array(bytes)], 'anh.png', { type: 'image/png' });

describe('uploadCardImage', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('Cloudinary: gửi form gồm các trường đã ký và tệp, trả địa chỉ công khai', async () => {
    vi.mocked(http).mockResolvedValue({
      data: {
        uploadUrl: 'https://api.cloudinary.com/v1_1/demo/image/upload',
        fields: { api_key: 'k', signature: 's', public_id: 'cards/u1/a' },
        publicUrl: 'https://res.cloudinary.com/demo/image/upload/cards/u1/a.webp',
        expiresAt: '2026-11-29T00:05:00.000Z',
      },
    });
    const fetchMock = vi.fn().mockResolvedValue(new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const file = png(10);

    await expect(uploadCardImage(file)).resolves.toBe(
      'https://res.cloudinary.com/demo/image/upload/cards/u1/a.webp',
    );
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://api.cloudinary.com/v1_1/demo/image/upload');
    expect(init.method).toBe('POST');
    const form = init.body as FormData;
    expect(form.get('signature')).toBe('s');
    expect(form.get('public_id')).toBe('cards/u1/a');
    expect(form.get('file')).toBeInstanceOf(File);
  });
});

describe('checkImageFile', () => {
  it('nhận ảnh tới 15 MB vì sẽ được thu nhỏ, chặn loại lạ', () => {
    expect(checkImageFile(png(5 * 1024 * 1024))).toBeNull();
    expect(checkImageFile(png(15 * 1024 * 1024 + 1))).toBe('image.tooLarge');
    expect(checkImageFile(new File(['x'], 'a.gif', { type: 'image/gif' }))).toBe('image.type');
  });
});
