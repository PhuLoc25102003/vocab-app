import { AiInfraModule } from './infrastructure/ai/ai.module';
import { AiModule } from './modules/ai/ai.module';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { AuthCoreModule } from './common/auth/auth-core.module';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { ApiRateLimitGuard } from './common/guards/api-rate-limit.guard';
import { AuthGuard } from './common/guards/auth.guard';
import { OwnershipGuard } from './common/guards/ownership.guard';
import { RolesGuard } from './common/guards/roles.guard';
import { RequestIdInterceptor } from './common/interceptors/request-id.interceptor';
import { validateEnv } from './config/env';
import { MailModule } from './infrastructure/mail/mail.module';
import { PushModule } from './infrastructure/push/push.module';
import { StorageModule } from './infrastructure/storage/storage.module';
import { TtsInfraModule } from './infrastructure/tts/tts.module';
import { RedisModule } from './infrastructure/redis/redis.module';
import { PrismaModule } from './infrastructure/prisma/prisma.module';
import { AuthModule } from './modules/auth/auth.module';
import { CardsModule } from './modules/cards/cards.module';
import { HealthModule } from './modules/health/health.module';
import { AdminModule } from './modules/admin/admin.module';
import { ClassesModule } from './modules/classes/classes.module';
import { FoldersModule } from './modules/folders/folders.module';
import { ImportModule } from './modules/import/import.module';
import { LeaderboardModule } from './modules/leaderboard/leaderboard.module';
import { JobsModule } from './modules/jobs/jobs.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { ProgressModule } from './modules/progress/progress.module';
import { SetsModule } from './modules/sets/sets.module';
import { QuizModule } from './modules/quiz/quiz.module';
import { StudyModule } from './modules/study/study.module';
import { TtsModule } from './modules/tts/tts.module';
import { UploadsModule } from './modules/uploads/uploads.module';
import { UsageModule } from './modules/usage/usage.module';
import { UsersModule } from './modules/users/users.module';
import { PresenceModule } from './modules/presence/presence.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    PrismaModule,
    MailModule,
    PushModule,
    RedisModule,
    StorageModule,
    TtsInfraModule,
    AuthCoreModule,
    AuthModule,
    UsersModule,
    UsageModule,
    PresenceModule,
    SetsModule,
    CardsModule,
    FoldersModule,
    ClassesModule,
    AdminModule,
    ImportModule,
    StudyModule,
    QuizModule,
    ProgressModule,
    LeaderboardModule,
    NotificationsModule,
    JobsModule,
    HealthModule,
    TtsModule,
    UploadsModule,
    AiInfraModule,
    AiModule,
  ],
  providers: [
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
    // Guard toàn cục chạy theo đúng thứ tự khai báo.
    { provide: APP_GUARD, useClass: AuthGuard },
    { provide: APP_GUARD, useClass: ApiRateLimitGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_GUARD, useClass: OwnershipGuard },
    { provide: APP_INTERCEPTOR, useClass: RequestIdInterceptor },
  ],
})
export class AppModule {}
