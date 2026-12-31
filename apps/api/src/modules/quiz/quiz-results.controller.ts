import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { paginationSchema, type Pagination } from '@vocab/shared';
import { CheckOwnership } from '../../common/decorators/check-ownership.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { CurrentUserData } from '../../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { QuizService } from './quiz.service';

/** Bài kiểm tra nhanh học sinh đã làm khi đang đăng nhập. */
@ApiTags('quiz')
@ApiBearerAuth()
@Controller('quiz-results')
export class QuizResultsController {
  constructor(private readonly quiz: QuizService) {}

  @Get()
  @ApiOperation({ summary: 'Bài kiểm tra nhanh của tôi, mới nhất trước' })
  list(
    @CurrentUser() user: CurrentUserData,
    @Query(new ZodValidationPipe(paginationSchema)) query: Pagination,
  ) {
    return this.quiz.listMine(user.id, query);
  }

  @Get(':id')
  @CheckOwnership('quizEntry')
  @ApiOperation({ summary: 'Xem lại một bài, có đáp án khi giáo viên cho xem hoặc phòng đã đóng' })
  get(@Param('id') id: string) {
    return this.quiz.getMine(id);
  }
}
