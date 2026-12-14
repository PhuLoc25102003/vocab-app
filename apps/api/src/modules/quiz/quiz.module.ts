import { Module } from '@nestjs/common';
import { QuizGuestController } from './quiz-guest.controller';
import { QuizRoomsController } from './quiz-rooms.controller';
import { QuizRepository } from './quiz.repository';
import { QuizService } from './quiz.service';

@Module({
  controllers: [QuizRoomsController, QuizGuestController],
  providers: [QuizService, QuizRepository],
})
export class QuizModule {}
