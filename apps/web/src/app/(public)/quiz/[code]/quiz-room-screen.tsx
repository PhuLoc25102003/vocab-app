'use client';

import { useAccountName } from '@/features/auth/use-account-name';
import { QuizRoom } from '@/features/quiz/components/quiz-room';
import { QuestionPaper } from '@/features/study/modes/test/question-paper';

/** Feature không import lẫn nhau, nên đề của chế độ Kiểm tra được ghép vào phòng ở tầng trang. */
export function QuizRoomScreen({ code }: { code: string }) {
  const accountName = useAccountName();
  return (
    <QuizRoom
      code={code}
      accountName={accountName}
      renderPaper={({ questions, ...paper }) => (
        <QuestionPaper
          {...paper}
          items={questions.map(({ skill, ...question }) => ({ ...question, mode: skill }))}
        />
      )}
    />
  );
}
