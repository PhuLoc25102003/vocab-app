import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { aiFillCardsSchema, type AiFillCardsInput } from '@vocab/shared';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { CurrentUserData } from '../../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { AiService } from './ai.service';

@ApiTags('ai')
@ApiBearerAuth()
@Controller('ai')
export class AiController {
  constructor(private readonly ai: AiService) {}

  @Get('config')
  @ApiOperation({ summary: 'Tính năng AI đang bật và số lượt mỗi ngày' })
  config() {
    return this.ai.getConfig();
  }

  @Post('cards')
  @HttpCode(200)
  @ApiOperation({ summary: 'AI soạn thẻ từ danh sách từ, cụm từ học sinh gõ' })
  fillCards(
    @CurrentUser() user: CurrentUserData,
    @Body(new ZodValidationPipe(aiFillCardsSchema)) body: AiFillCardsInput,
  ) {
    return this.ai.fillCards(user.id, body);
  }
}
