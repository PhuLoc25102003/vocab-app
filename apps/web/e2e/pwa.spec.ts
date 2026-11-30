import { expect, test } from '@playwright/test';

test('cài được như ứng dụng, service worker chỉ để nhận thông báo', async ({ page, request }) => {
  const manifest = await (await request.get('/manifest.webmanifest')).json();
  expect(manifest).toMatchObject({ display: 'standalone', start_url: '/dashboard' });

  const icon = await request.get('/pwa-icon/192');
  expect(icon.status()).toBe(200);
  expect(icon.headers()['content-type']).toContain('image/png');
  expect((await request.get('/pwa-icon/100')).status()).toBe(404);

  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  // Không còn lưu tạm trang hay tài nguyên để học offline.
  expect(await page.evaluate(() => caches.keys())).toEqual([]);
  expect((await request.get('/offline')).status()).toBe(404);
});
