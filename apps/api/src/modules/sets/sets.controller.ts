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
  Put,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  createSetSchema,
  importCardsSchema,
  publicSeriesQuerySchema,
  publicSetQuerySchema,
  replaceCardsSchema,
  updateSetSchema,
  mySetQuerySchema,
  MySetQuery,
} from '@vocab/shared';
import type {
  CreateSetDto,
  ImportCardsDto,
  PublicSeriesQuery,
  PublicSetQuery,
  ReplaceCardsDto,
  UpdateSetDto,
} from '@vocab/shared';
import { ApiZodBody } from '../../common/decorators/api-zod-body.decorator';
import { CheckOwnership } from '../../common/decorators/check-ownership.decorator';
import { CurrentUser, OptionalUser } from '../../common/decorators/current-user.decorator';
import type { CurrentUserData } from '../../common/decorators/current-user.decorator';
import { OptionalAuth, Public } from '../../common/decorators/public.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { SetLearnersService } from './set-learners.service';
import { SetsService } from './sets.service';

@ApiTags('sets')
@ApiBearerAuth()
@Controller('sets')
export class SetsController {
  constructor(
    private readonly sets: SetsService,
    private readonly setLearners: SetLearnersService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Danh sách bộ từ của tôi' })
  listMine(
    @CurrentUser() user: CurrentUserData,
    @Query(new ZodValidationPipe(mySetQuerySchema)) query: MySetQuery,
  ) {
    return this.sets.listMine(user.id, query);
  }

  // Phải khai báo trước `:id`.
  @Get('options')
  @ApiOperation({ summary: 'Danh sách gọn bộ từ của tôi để chọn (không phân trang)' })
  listMyOptions(@CurrentUser() user: CurrentUserData) {
    return this.sets.listMyOptions(user.id);
  }

  // Phải khai báo trước `:id`.
  @Public()
  @Get('public')
  @ApiOperation({ summary: 'Tìm bộ từ công khai' })
  listPublic(@Query(new ZodValidationPipe(publicSetQuerySchema)) query: PublicSetQuery) {
    return this.sets.listPublic(query);
  }

  @Public()
  @Get('public/series')
  @ApiOperation({ summary: 'Danh sách sách và bộ sưu tập công khai' })
  listPublicSeries(
    @Query(new ZodValidationPipe(publicSeriesQuerySchema)) query: PublicSeriesQuery,
  ) {
    return this.sets.listPublicSeries(query);
  }

  @Get(':id/learners')
  @CheckOwnership('set')
  @ApiOperation({ summary: 'Số người đã học bộ từ, không có tên' })
  learners(@Param('id') id: string, @CurrentUser() user: CurrentUserData) {
    return this.setLearners.count(id, user.id);
  }

  @Get(':id/teacher-invite')
  @ApiOperation({ summary: 'Lời mời vào lớp của chủ bộ từ, không có mã lớp' })
  teacherInvite(@Param('id') id: string, @CurrentUser() user: CurrentUserData) {
    return this.setLearners.invite(id, user.id, user.role);
  }

  @OptionalAuth()
  @Get(':id')
  @ApiOperation({ summary: 'Xem bộ từ kèm thẻ' })
  getById(@Param('id') id: string, @OptionalUser() viewer: CurrentUserData | null) {
    return this.sets.getById(id, viewer);
  }

  @Post()
  @ApiOperation({ summary: 'Tạo bộ từ kèm danh sách thẻ' })
  @ApiZodBody(createSetSchema)
  create(
    @CurrentUser() user: CurrentUserData,
    @Body(new ZodValidationPipe(createSetSchema)) dto: CreateSetDto,
  ) {
    return this.sets.create(user, dto);
  }

  @Post(':id/duplicate')
  @ApiOperation({ summary: 'Sao chép bộ từ về tài khoản của tôi' })
  duplicate(@Param('id') id: string, @CurrentUser() user: CurrentUserData) {
    return this.sets.duplicate(id, user);
  }

  @Patch(':id')
  @CheckOwnership('set')
  @ApiOperation({ summary: 'Sửa thông tin bộ từ' })
  @ApiZodBody(updateSetSchema)
  update(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateSetSchema)) dto: UpdateSetDto,
    @CurrentUser() user: CurrentUserData,
  ) {
    return this.sets.update(id, dto, user);
  }

  @Put(':id/cards')
  @CheckOwnership('set')
  @ApiOperation({ summary: 'Lưu toàn bộ thẻ của bộ từ' })
  @ApiZodBody(replaceCardsSchema)
  replaceCards(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(replaceCardsSchema)) dto: ReplaceCardsDto,
  ) {
    return this.sets.replaceCards(id, dto);
  }

  @Post(':id/import')
  @CheckOwnership('set')
  @ApiOperation({ summary: 'Thêm thẻ đã nhập vào cuối bộ từ' })
  @ApiZodBody(importCardsSchema)
  importCards(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(importCardsSchema)) dto: ImportCardsDto,
  ) {
    return this.sets.importCards(id, dto);
  }

  @Delete(':id')
  @CheckOwnership('set')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Xoá mềm bộ từ' })
  remove(@Param('id') id: string): Promise<void> {
    return this.sets.remove(id);
  }
}
