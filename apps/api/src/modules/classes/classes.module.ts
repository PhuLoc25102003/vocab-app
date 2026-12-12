import { UsageModule } from '../usage/usage.module';
import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module';
import { AssignmentsRepository } from './assignments.repository';
import { AssignmentsService } from './assignments.service';
import { ClassMembersRepository } from './class-members.repository';
import { ClassMembersService } from './class-members.service';
import { ClassMembershipController } from './class-membership.controller';
import { ClassProgressRepository } from './class-progress.repository';
import { ClassProgressService } from './class-progress.service';
import { ClassReportRepository } from './class-report.repository';
import { ClassReportService } from './class-report.service';
import { ClassResultsRepository } from './class-results.repository';
import { ClassResultsService } from './class-results.service';
import { ClassesController } from './classes.controller';
import { ClassesRepository } from './classes.repository';
import { ClassesService } from './classes.service';
import { JoinRequestsController, TeacherJoinRequestsController } from './join-requests.controller';
import { JoinRequestsRepository } from './join-requests.repository';
import { JoinRequestsService } from './join-requests.service';
import { TeacherOverviewController } from './teacher-overview.controller';
import { TeacherOverviewRepository } from './teacher-overview.repository';
import { TeacherOverviewService } from './teacher-overview.service';

@Module({
  imports: [NotificationsModule, UsageModule],
  controllers: [
    ClassMembershipController,
    JoinRequestsController,
    TeacherJoinRequestsController,
    ClassesController,
    TeacherOverviewController,
  ],
  providers: [
    ClassesService,
    ClassesRepository,
    ClassMembersService,
    ClassMembersRepository,
    AssignmentsService,
    AssignmentsRepository,
    ClassResultsService,
    ClassResultsRepository,
    ClassProgressService,
    ClassProgressRepository,
    ClassReportService,
    ClassReportRepository,
    JoinRequestsService,
    JoinRequestsRepository,
    TeacherOverviewService,
    TeacherOverviewRepository,
  ],
})
export class ClassesModule {}
