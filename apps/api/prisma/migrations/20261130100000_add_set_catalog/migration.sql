-- CreateEnum
CREATE TYPE "SetCategory" AS ENUM ('CENTER', 'TEXTBOOK', 'TOPIC', 'OCCASION');

-- CreateEnum
CREATE TYPE "SetLevel" AS ENUM ('EASY', 'MEDIUM', 'HARD');

-- AlterTable
ALTER TABLE "StudySet" ADD COLUMN     "category" "SetCategory",
ADD COLUMN     "grade" INTEGER,
ADD COLUMN     "gradeMax" INTEGER,
ADD COLUMN     "level" "SetLevel",
ADD COLUMN     "series" TEXT,
ADD COLUMN     "seriesOrder" INTEGER,
ADD COLUMN     "topic" TEXT;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "grade" INTEGER;

-- CreateIndex
CREATE INDEX "StudySet_visibility_grade_idx" ON "StudySet"("visibility", "grade");

-- CreateIndex
CREATE INDEX "StudySet_ownerId_series_seriesOrder_idx" ON "StudySet"("ownerId", "series", "seriesOrder");
