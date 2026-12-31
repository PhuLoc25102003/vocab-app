import { Module } from '@nestjs/common';
import { QuizGuestController } from './quiz-guest.controller';
import { QuizResultsController } from './quiz-results.controller';
import { QuizRoomsController } from './quiz-rooms.controller';
import { QuizRepository } from './quiz.repository';
import { QuizService } from './quiz.service';

@Module({
  controllers: [QuizRoomsController, QuizGuestController, QuizResultsController],
  providers: [QuizService, QuizRepository],
})
export class QuizModule {}
