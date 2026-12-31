/**
 * Chạy ở `<head>` trước khi vẽ: Android gắn `data-lite` cho `<html>` để thanh dính màn hình dùng nền
 * gần đục thay cho blur (xem `globals.css`).
 */
export const liteGlassInitScript =
  "if(/Android/i.test(navigator.userAgent))document.documentElement.setAttribute('data-lite','')";
