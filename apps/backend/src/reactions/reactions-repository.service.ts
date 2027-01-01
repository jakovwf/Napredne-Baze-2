import { Injectable } from '@nestjs/common';
import { ClientSession, Collection, ObjectId } from 'mongodb';
import { MongoService } from '../mongo/mongo.service';
import { PostDoc } from '../posts/post';
import { ReactionDoc } from './reaction';

export type ReactedPost = Pick<PostDoc, '_id' | 'reactions'>;

@Injectable()
export class ReactionsRepositoryService {
  private readonly reactions: Collection<ReactionDoc>;
  private readonly posts: Collection<PostDoc>;

  constructor(mongo: MongoService) {
    this.reactions = mongo.db.collection<ReactionDoc>('reactions');
    this.posts = mongo.db.collection<PostDoc>('posts');
  }

  async listEmojis(postId: ObjectId, userId: ObjectId): Promise<string[]> {
    const reactions = await this.reactions
      .find({ postId, userId })
      .project<Pick<ReactionDoc, 'emoji'>>({ _id: 0, emoji: 1 })
      .toArray();
    return reactions.map((reaction) => reaction.emoji);
  }

  findPost(slug: string, session?: ClientSession): Promise<ReactedPost | null> {
    return this.posts.findOne<ReactedPost>(
      { slug, status: 'published' },
      { projection: { reactions: 1 }, session },
    );
  }

  async insert(
    postId: ObjectId,
    userId: ObjectId,
    emoji: string,
    session: ClientSession,
  ): Promise<void> {
    await this.reactions.insertOne(
      { _id: new ObjectId(), postId, userId, emoji, createdAt: new Date() },
      { session },
    );
  }

  async delete(
    postId: ObjectId,
    userId: ObjectId,
    emoji: string,
    session: ClientSession,
  ): Promise<boolean> {
    const { deletedCount } = await this.reactions.deleteOne({ postId, userId, emoji }, { session });
    return deletedCount === 1;
  }

  async incrementCount(
    _id: ObjectId,
    emoji: string,
    step: 1 | -1,
    session: ClientSession,
  ): Promise<void> {
    await this.posts.updateOne({ _id }, { $inc: { [`reactions.${emoji}`]: step } }, { session });
  }

  async unsetCount(_id: ObjectId, emoji: string, session: ClientSession): Promise<void> {
    await this.posts.updateOne({ _id }, { $unset: { [`reactions.${emoji}`]: '' } }, { session });
  }
}
