import { AuthUser } from '@blog/shared';
import { Request } from 'express';

export interface AuthenticatedRequest extends Request {
  user?: AuthUser;
}

export const SESSION_COOKIE = 'sid';
