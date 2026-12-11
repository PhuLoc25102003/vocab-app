import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module';
import { ProgressModule } from '../progress/progress.module';
import { JobsController } from './jobs.controller';
import { ClassReportRepository } from '../classes/class-report.repository';
import { RemindersRepository } from './reminders.repository';
import { RemindersService } from './reminders.service';

@Module({
  imports: [NotificationsModule, ProgressModule],
  controllers: [JobsController],
  providers: [RemindersService, RemindersRepository, ClassReportRepository],
})
export class JobsModule {}
