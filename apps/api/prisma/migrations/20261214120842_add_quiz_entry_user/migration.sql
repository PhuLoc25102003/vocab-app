-- AlterTable
ALTER TABLE "QuizEntry" ADD COLUMN     "userId" TEXT;

-- CreateIndex
CREATE INDEX "QuizEntry_userId_submittedAt_idx" ON "QuizEntry"("userId", "submittedAt");

-- AddForeignKey
ALTER TABLE "QuizEntry" ADD CONSTRAINT "QuizEntry_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
