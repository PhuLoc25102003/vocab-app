-- AlterEnum
ALTER TYPE "StudyMode" ADD VALUE 'SENTENCE';

-- AlterTable
ALTER TABLE "Attempt" ADD COLUMN     "feedback" JSONB;
