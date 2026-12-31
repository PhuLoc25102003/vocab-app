-- Ảnh bìa minh hoạ chủ đề của bộ từ. Cột cho phép null nên API cũ vẫn chạy trong lúc deploy.
ALTER TABLE "StudySet" ADD COLUMN "coverImageUrl" TEXT;
