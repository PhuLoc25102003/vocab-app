import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { usageEventSchema, type UsageEventInput } from '@vocab/shared';
import { ApiZodBody } from '../../common/decorators/api-zod-body.decorator';
import { CurrentUser, type CurrentUserData } from '../../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { UsageService } from './usage.service';

@ApiTags('usage')
@ApiBearerAuth()
@Controller('usage-events')
export class UsageController {
  constructor(private readonly usage: UsageService) {}

  @Post()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Ghi một lần dùng xuất Excel hoặc in báo cáo' })
  @ApiZodBody(usageEventSchema)
  async record(
    @CurrentUser() user: CurrentUserData,
    @Body(new ZodValidationPipe(usageEventSchema)) { type }: UsageEventInput,
  ): Promise<void> {
    await this.usage.record(user.id, type);
  }
}
