import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { DatabaseHealthResponse, HealthResponse } from '@vocab/shared';
import { Public } from '../../common/decorators/public.decorator';
import { SkipApiRateLimit } from '../../common/decorators/skip-api-rate-limit.decorator';
import { HealthService } from './health.service';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  /**
   * Render và monitor gọi route này liên tục nên không được chạm database:
   * mỗi truy vấn giữ Neon thức và trừ vào hạn mức compute hằng tháng.
   */
  @Public()
  @SkipApiRateLimit()
  @Get()
  @ApiOperation({ summary: 'Kiểm tra API còn chạy, không truy vấn database' })
  check(): HealthResponse {
    return { status: 'ok' };
  }

  @Public()
  @Get('db')
  @ApiOperation({ summary: 'Kiểm tra kết nối database, chỉ gọi tay khi cần' })
  checkDatabase(): Promise<DatabaseHealthResponse> {
    return this.healthService.checkDatabase();
  }
}
