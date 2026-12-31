import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  createQuizRoomSchema,
  paginationSchema,
  quizEntryListQuerySchema,
  updateQuizRoomSchema,
  type CreateQuizRoomInput,
  type Pagination,
  type UpdateQuizRoomInput,
} from '@vocab/shared';
import { ApiZodBody } from '../../common/decorators/api-zod-body.decorator';
import { CheckOwnership } from '../../common/decorators/check-ownership.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { CurrentUserData } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { QuizService } from './quiz.service';

/** Phía giáo viên: tạo phòng kiểm tra nhanh, theo dõi và xem kết quả. */
@ApiTags('quiz')
@ApiBearerAuth()
@Controller('quiz-rooms')
@Roles('TEACHER', 'ADMIN')
export class QuizRoomsController {
  constructor(private readonly quiz: QuizService) {}

  @Get()
  @ApiOperation({ summary: 'Phòng kiểm tra của tôi, mới nhất trước' })
  list(
    @CurrentUser() user: CurrentUserData,
    @Query(new ZodValidationPipe(paginationSchema)) query: Pagination,
  ) {
    return this.quiz.list(user.id, query);
  }

  @Post()
  @ApiOperation({ summary: 'Tạo phòng từ bộ từ của tôi hoặc bộ công khai, chụp lại đề' })
  @ApiZodBody(createQuizRoomSchema)
  create(
    @CurrentUser() user: CurrentUserData,
    @Body(new ZodValidationPipe(createQuizRoomSchema)) dto: CreateQuizRoomInput,
  ) {
    return this.quiz.create(user.id, dto);
  }

  @Get(':id')
  @CheckOwnership('quizRoom')
  @ApiOperation({ summary: 'Thông tin phòng và đề kèm đáp án' })
  get(@Param('id') id: string) {
    return this.quiz.get(id);
  }

  @Patch(':id')
  @CheckOwnership('quizRoom')
  @ApiOperation({ summary: 'Đóng hoặc mở lại phòng' })
  @ApiZodBody(updateQuizRoomSchema)
  update(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateQuizRoomSchema)) dto: UpdateQuizRoomInput,
  ) {
    return this.quiz.setOpen(id, dto.open);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @CheckOwnership('quizRoom')
  @ApiOperation({ summary: 'Xoá phòng và toàn bộ kết quả' })
  remove(@Param('id') id: string): Promise<void> {
    return this.quiz.remove(id);
  }

  @Get(':id/entries')
  @CheckOwnership('quizRoom')
  @ApiOperation({ summary: 'Học sinh trong phòng và bài làm' })
  entries(
    @Param('id') id: string,
    @Query(new ZodValidationPipe(quizEntryListQuerySchema)) query: Pagination,
  ) {
    return this.quiz.listEntries(id, query);
  }

  @Delete(':id/entries/:entryId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @CheckOwnership('quizRoom')
  @ApiOperation({ summary: 'Xoá lượt làm để học sinh dùng lại tên và làm lại' })
  removeEntry(@Param('id') id: string, @Param('entryId') entryId: string): Promise<void> {
    return this.quiz.removeEntry(id, entryId);
  }
}
