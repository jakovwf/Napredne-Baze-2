import { ObjectId } from 'mongodb';

export interface ReactionDoc {
  _id: ObjectId;
  postId: ObjectId;
  userId: ObjectId;
  emoji: string;
  createdAt: Date;
}
