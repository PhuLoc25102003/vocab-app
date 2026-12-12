import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  acceptJoinRequestSchema,
  createJoinRequestSchema,
  joinClassSchema,
  paginationSchema,
  teacherSearchQuerySchema,
  type AcceptJoinRequestInput,
  type CreateJoinRequestInput,
  type Pagination,
  type TeacherSearchQuery,
} from '@vocab/shared';
import { ApiZodBody } from '../../common/decorators/api-zod-body.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { CurrentUserData } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { JoinRequestsService } from './join-requests.service';

/** Phía học sinh: xem link mời, tìm giáo viên, xin vào lớp. */
@ApiTags('classes')
@ApiBearerAuth()
@Controller('classes')
export class JoinRequestsController {
  constructor(private readonly requests: JoinRequestsService) {}

  @Public()
  @Get('invites/:joinCode')
  @ApiOperation({ summary: 'Tên lớp và giáo viên từ mã trong link mời, khách gọi được' })
  invite(
    @Param('joinCode', new ZodValidationPipe(joinClassSchema.shape.joinCode)) joinCode: string,
  ) {
    return this.requests.invite(joinCode);
  }

  @Get('teachers')
  @ApiOperation({ summary: 'Tìm giáo viên có lớp và có bộ từ công khai theo tên' })
  searchTeachers(
    @CurrentUser() user: CurrentUserData,
    @Query(new ZodValidationPipe(teacherSearchQuerySchema)) query: TeacherSearchQuery,
  ) {
    return this.requests.searchTeachers(user.id, query);
  }

  @Get('join-requests')
  @ApiOperation({ summary: 'Yêu cầu vào lớp tôi đã gửi' })
  listMine(
    @CurrentUser() user: CurrentUserData,
    @Query(new ZodValidationPipe(paginationSchema)) query: Pagination,
  ) {
    return this.requests.listMine(user.id, query);
  }

  @Post('join-requests')
  @Roles('STUDENT')
  @ApiOperation({ summary: 'Xin vào lớp của một giáo viên, gửi lại không bị trùng' })
  @ApiZodBody(createJoinRequestSchema)
  create(
    @CurrentUser() user: CurrentUserData,
    @Body(new ZodValidationPipe(createJoinRequestSchema)) dto: CreateJoinRequestInput,
  ) {
    return this.requests.create(user.id, dto);
  }

  @Delete('join-requests/:requestId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Rút yêu cầu đang chờ của tôi' })
  withdraw(
    @Param('requestId') requestId: string,
    @CurrentUser() user: CurrentUserData,
  ): Promise<void> {
    return this.requests.withdraw(requestId, user.id);
  }
}

/** Phía giáo viên: chỉ thấy và xử lý yêu cầu gửi cho chính mình. */
@ApiTags('teacher')
@ApiBearerAuth()
@Controller('teacher/join-requests')
@Roles('TEACHER', 'ADMIN')
export class TeacherJoinRequestsController {
  constructor(private readonly requests: JoinRequestsService) {}

  @Get()
  @ApiOperation({ summary: 'Học sinh đang xin vào lớp của tôi' })
  list(
    @CurrentUser() user: CurrentUserData,
    @Query(new ZodValidationPipe(paginationSchema)) query: Pagination,
  ) {
    return this.requests.listForTeacher(user.id, query);
  }

  @Post(':requestId/accept')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Nhận học sinh vào một lớp đang mở của tôi' })
  @ApiZodBody(acceptJoinRequestSchema)
  accept(
    @Param('requestId') requestId: string,
    @CurrentUser() user: CurrentUserData,
    @Body(new ZodValidationPipe(acceptJoinRequestSchema)) dto: AcceptJoinRequestInput,
  ): Promise<void> {
    return this.requests.accept(requestId, user.id, dto);
  }

  @Post(':requestId/decline')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Từ chối yêu cầu vào lớp' })
  decline(
    @Param('requestId') requestId: string,
    @CurrentUser() user: CurrentUserData,
  ): Promise<void> {
    return this.requests.decline(requestId, user.id);
  }
}
