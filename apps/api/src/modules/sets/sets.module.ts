import { UploadsModule } from '../uploads/uploads.module';
import { PublicSetCacheModule } from './public-set-cache.module';
import { Module } from '@nestjs/common';
import { UsageModule } from '../usage/usage.module';
import { SetLearnersRepository } from './set-learners.repository';
import { SetLearnersService } from './set-learners.service';
import { SetsController } from './sets.controller';
import { SetsRepository } from './sets.repository';
import { SetsPurgeService } from './sets-purge.service';
import { SetsService } from './sets.service';

@Module({
  imports: [PublicSetCacheModule, UploadsModule, UsageModule],
  controllers: [SetsController],
  providers: [
    SetsService,
    SetsRepository,
    SetsPurgeService,
    SetLearnersService,
    SetLearnersRepository,
  ],
})
export class SetsModule {}
