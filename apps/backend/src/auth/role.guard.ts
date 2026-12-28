import { CanActivate, ExecutionContext, ForbiddenException, Type, mixin } from '@nestjs/common';
import { UserRole } from '@blog/shared';
import { AuthenticatedRequest } from './auth-request';

export function RoleGuard(role: UserRole): Type<CanActivate> {
  class RoleGuardMixin implements CanActivate {
    canActivate(context: ExecutionContext): boolean {
      const { user } = context.switchToHttp().getRequest<AuthenticatedRequest>();
      if (user?.role !== role) throw new ForbiddenException('Nemate dozvolu za ovu radnju');
      return true;
    }
  }
  return mixin(RoleGuardMixin);
}
