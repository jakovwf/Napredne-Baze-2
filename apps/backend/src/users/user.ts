import { UserRole } from '@blog/shared';
import { ObjectId } from 'mongodb';

export interface UserDoc {
  _id: ObjectId;
  username: string;
  passwordHash: string;
  role: UserRole;
  disabled: boolean;
  createdAt: Date;
}
