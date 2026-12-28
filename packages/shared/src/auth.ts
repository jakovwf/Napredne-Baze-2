import { UserRole } from './roles';

export interface AuthUser {
  id: string;
  username: string;
  role: UserRole;
}
