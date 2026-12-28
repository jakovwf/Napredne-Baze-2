import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { OptionalSessionGuard } from './optional-session.guard';
import { SessionGuard } from './session.guard';
import { SessionsService } from './sessions.service';

@Module({
  imports: [UsersModule],
  controllers: [AuthController],
  providers: [AuthService, SessionsService, SessionGuard, OptionalSessionGuard],
  exports: [AuthService, SessionsService, SessionGuard, OptionalSessionGuard],
})
export class AuthModule {}
