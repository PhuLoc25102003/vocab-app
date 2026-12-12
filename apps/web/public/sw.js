/* Service worker của Nhớ Từ: chỉ nhận thông báo đẩy (Web Push). Không lưu tạm trang hay dữ liệu;
   bản cũ từng lưu tài nguyên tĩnh và bộ từ để học offline, cài bản này thì dọn sạch phần đó. */
const LEGACY_OFFLINE_DB = 'vocab-offline';

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.map((key) => caches.delete(key))))
      .then(
        () =>
          new Promise((resolve) => {
            const request = indexedDB.deleteDatabase(LEGACY_OFFLINE_DB);
            request.onsuccess = request.onerror = request.onblocked = () => resolve();
          }),
      )
      .then(() => self.clients.claim()),
  );
});

/* Web Push (việc 7.8). Máy chủ chỉ gửi { type, data, href }, câu chữ dựng ở đây theo ngôn ngữ
   người dùng chọn (cookie vocab.locale), không có thì theo ngôn ngữ của trình duyệt. */
const PUSH_TEXT = {
  vi: {
    title: 'Nhớ Từ',
    TEST: () => 'Thông báo thử: nhắc học đã hoạt động trên thiết bị này.',
    ASSIGNMENT_NEW: (d) => `Bài tập mới ở lớp ${d.className}: ${d.setTitle}`,
    ASSIGNMENT_DUE: (d) => `Sắp hết hạn: ${d.setTitle}. Làm ngay để kịp nộp nhé.`,
    TEACHER_REMINDER: (d) =>
      `${d.teacherName} nhắc bạn: lớp ${d.className} còn ${d.count} bài chưa nộp.`,
    JOIN_REQUEST: (d) => `${d.studentName} xin vào lớp của bạn.`,
    JOIN_ACCEPTED: (d) => `${d.teacherName} đã nhận bạn vào ${d.className}.`,
    REVIEW_DUE: (d) =>
      d.streakDays > 0
        ? `🔥 Chuỗi ${d.streakDays} ngày sắp mất! ${d.count > 0 ? `Còn ${d.count} thẻ cần ôn.` : 'Học một phiên để giữ chuỗi.'}`
        : `Đến giờ ôn tập: ${d.count} thẻ đang chờ bạn.`,
  },
  en: {
    title: 'Nhớ Từ',
    TEST: () => 'Test notification: reminders work on this device.',
    ASSIGNMENT_NEW: (d) => `New assignment in ${d.className}: ${d.setTitle}`,
    ASSIGNMENT_DUE: (d) => `Due soon: ${d.setTitle}. Finish it in time.`,
    TEACHER_REMINDER: (d) =>
      `${d.teacherName} reminds you: ${d.count} assignments left in ${d.className}.`,
    JOIN_REQUEST: (d) => `${d.studentName} wants to join your class.`,
    JOIN_ACCEPTED: (d) => `${d.teacherName} accepted you into ${d.className}.`,
    REVIEW_DUE: (d) =>
      d.streakDays > 0
        ? `🔥 Your ${d.streakDays}-day streak is about to end! ${d.count > 0 ? `${d.count} cards to review.` : 'Study one session to keep it.'}`
        : `Time to review: ${d.count} cards are waiting.`,
  },
};

async function pushLocale() {
  try {
    const cookie = self.cookieStore ? await self.cookieStore.get('vocab.locale') : null;
    if (cookie && (cookie.value === 'vi' || cookie.value === 'en')) return cookie.value;
  } catch {
    // cookieStore không có ở mọi trình duyệt.
  }
  return (self.navigator.language || 'vi').toLowerCase().startsWith('vi') ? 'vi' : 'en';
}

self.addEventListener('push', (event) => {
  event.waitUntil(
    (async () => {
      let payload;
      try {
        payload = event.data ? event.data.json() : null;
      } catch {
        payload = null;
      }
      const text = PUSH_TEXT[await pushLocale()];
      const render = payload && text[payload.type];
      await self.registration.showNotification(text.title, {
        body: render ? render(payload.data || {}) : '',
        icon: '/pwa-icon/192',
        badge: '/pwa-icon/192',
        // Cùng loại thì thay thông báo cũ, không chồng nhiều cái.
        tag: payload ? payload.type : 'vocab',
        data: { href: (payload && payload.href) || '/dashboard' },
      });
    })(),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const href = new URL(event.notification.data?.href || '/dashboard', self.location.origin).href;
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const open = windows.find((client) => client.url.startsWith(self.location.origin));
      if (open) {
        await open.focus();
        return open.navigate(href);
      }
      return self.clients.openWindow(href);
    })(),
  );
});
