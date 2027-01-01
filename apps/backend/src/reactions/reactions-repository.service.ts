import { Injectable } from '@nestjs/common';
import { Collection, ObjectId } from 'mongodb';
import { MongoService } from '../mongo/mongo.service';
import { ReactionDoc } from './reaction';

@Injectable()
export class ReactionsRepositoryService {
  private readonly reactions: Collection<ReactionDoc>;

  constructor(mongo: MongoService) {
    this.reactions = mongo.db.collection<ReactionDoc>('reactions');
  }

  async listEmojis(postId: ObjectId, userId: ObjectId): Promise<string[]> {
    const reactions = await this.reactions
      .find({ postId, userId })
      .project<Pick<ReactionDoc, 'emoji'>>({ _id: 0, emoji: 1 })
      .toArray();
    return reactions.map((reaction) => reaction.emoji);
  }
}
