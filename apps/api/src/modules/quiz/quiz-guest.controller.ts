import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  joinQuizSchema,
  quizCodeSchema,
  submitQuizSchema,
  type JoinQuizInput,
  type SubmitQuizInput,
} from '@vocab/shared';
import { ApiZodBody } from '../../common/decorators/api-zod-body.decorator';
import { OptionalUser } from '../../common/decorators/current-user.decorator';
import type { CurrentUserData } from '../../common/decorators/current-user.decorator';
import { OptionalAuth, Public } from '../../common/decorators/public.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { QuizService } from './quiz.service';

/** Phía học sinh: không cần tài khoản, chỉ mã phòng và tên. Nộp bài cần token nhận lúc vào phòng. */
@ApiTags('quiz')
@Controller('quiz')
@Public()
export class QuizGuestController {
  constructor(private readonly quiz: QuizService) {}

  @Get(':code')
  @ApiOperation({ summary: 'Xem phòng trước khi vào, không có câu hỏi' })
  invite(@Param('code', new ZodValidationPipe(quizCodeSchema)) code: string) {
    return this.quiz.invite(code);
  }

  @Post(':code/entries')
  @OptionalAuth()
  @ApiOperation({ summary: 'Điền tên để vào phòng, trả đề không có đáp án và token nộp bài' })
  @ApiZodBody(joinQuizSchema)
  join(
    @Param('code', new ZodValidationPipe(quizCodeSchema)) code: string,
    @Body(new ZodValidationPipe(joinQuizSchema)) dto: JoinQuizInput,
    @OptionalUser() user: CurrentUserData | null,
  ) {
    return this.quiz.join(code, dto.name, user?.id ?? null);
  }

  @Post('entries/:entryId/submit')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Nộp bài một lần; gửi lại trả kết quả đã chấm' })
  @ApiZodBody(submitQuizSchema)
  submit(
    @Param('entryId') entryId: string,
    @Body(new ZodValidationPipe(submitQuizSchema)) dto: SubmitQuizInput,
  ) {
    return this.quiz.submit(entryId, dto);
  }
}
