import { Global, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AccessTokenService } from './access-token.service';
import { OwnershipRepository } from './ownership.repository';
import { TokenUserRepository } from './token-user.repository';
import { UserPresenceService } from './user-presence.service';
import { RealtimeHub } from '../realtime/realtime-hub.service';

/** Phần xác thực mà `AuthGuard` toàn cục cần. Secret được truyền theo từng lần ký. */
@Global()
@Module({
  imports: [JwtModule.register({})],
  providers: [
    AccessTokenService,
    OwnershipRepository,
    TokenUserRepository,
    UserPresenceService,
    RealtimeHub,
  ],
  exports: [
    JwtModule,
    AccessTokenService,
    OwnershipRepository,
    TokenUserRepository,
    UserPresenceService,
    RealtimeHub,
  ],
})
export class AuthCoreModule {}
