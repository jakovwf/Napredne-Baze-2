import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { AuthenticatedRequest, SESSION_COOKIE } from './auth-request';
import { AuthService, toAuthUser } from './auth.service';

@Injectable()
export class OptionalSessionGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const sessionId = request.cookies?.[SESSION_COOKIE] as string | undefined;
    const user = sessionId ? await this.auth.findUserBySession(sessionId) : null;
    if (user && !user.disabled) request.user = toAuthUser(user);
    return true;
  }
}
