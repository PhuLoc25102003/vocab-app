-- Tìm không dấu: "lop 6" ra "Lớp 6". Mỗi cột *Search giữ bản bỏ dấu, chữ thường của cột gốc,
-- do trigger ghi nên code không phải nhớ cập nhật. API bỏ dấu chữ người dùng gõ bằng
-- `normalizeSearch` trong @vocab/shared theo cùng quy tắc.
CREATE EXTENSION IF NOT EXISTS unaccent;

CREATE OR REPLACE FUNCTION search_normalize(value TEXT) RETURNS TEXT
LANGUAGE sql STABLE AS $$
  SELECT btrim(regexp_replace(lower(unaccent(coalesce(value, ''))), '\s+', ' ', 'g'))
$$;

-- AlterTable
ALTER TABLE "Class" ADD COLUMN     "nameSearch" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "StudySet" ADD COLUMN     "titleSearch" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "displayNameSearch" TEXT NOT NULL DEFAULT '';

CREATE OR REPLACE FUNCTION class_search_sync() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW."nameSearch" := search_normalize(NEW."name");
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION study_set_search_sync() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW."titleSearch" := search_normalize(NEW."title");
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION user_search_sync() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW."displayNameSearch" := search_normalize(NEW."displayName");
  RETURN NEW;
END $$;

CREATE TRIGGER class_search_sync BEFORE INSERT OR UPDATE OF "name" ON "Class"
  FOR EACH ROW EXECUTE FUNCTION class_search_sync();
CREATE TRIGGER study_set_search_sync BEFORE INSERT OR UPDATE OF "title" ON "StudySet"
  FOR EACH ROW EXECUTE FUNCTION study_set_search_sync();
CREATE TRIGGER user_search_sync BEFORE INSERT OR UPDATE OF "displayName" ON "User"
  FOR EACH ROW EXECUTE FUNCTION user_search_sync();

-- Backfill dữ liệu có sẵn.
UPDATE "Class" SET "nameSearch" = search_normalize("name");
UPDATE "StudySet" SET "titleSearch" = search_normalize("title");
UPDATE "User" SET "displayNameSearch" = search_normalize("displayName");
