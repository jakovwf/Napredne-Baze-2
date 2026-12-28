import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthenticatedRequest, SESSION_COOKIE } from './auth-request';
import { AuthService, toAuthUser } from './auth.service';

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const sessionId = request.cookies?.[SESSION_COOKIE] as string | undefined;
    const user = sessionId ? await this.auth.findUserBySession(sessionId) : null;
    if (!user) throw new UnauthorizedException('Niste prijavljeni');
    if (user.disabled) throw new ForbiddenException('Nalog je blokiran');
    request.user = toAuthUser(user);
    return true;
  }
}
