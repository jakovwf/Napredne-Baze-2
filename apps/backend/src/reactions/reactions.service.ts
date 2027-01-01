import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { AuthUser, LIMITS } from '@blog/shared';
import { MongoServerError, ObjectId } from 'mongodb';
import { MongoService } from '../mongo/mongo.service';
import { ReactedPost, ReactionsRepositoryService } from './reactions-repository.service';

const DUPLICATE_KEY = 11000;
const { maxDistinctEmojis } = LIMITS.reactions;

@Injectable()
export class ReactionsService {
  constructor(
    private readonly mongo: MongoService,
    private readonly reactions: ReactionsRepositoryService,
  ) {}

  async add(user: AuthUser, slug: string, emoji: string) {
    const userId = new ObjectId(user.id);
    try {
      await this.mongo.client.withSession((session) =>
        session.withTransaction(async () => {
          const post = this.assertFound(await this.reactions.findPost(slug, session));
          const isNew = !(emoji in post.reactions);
          if (isNew && Object.keys(post.reactions).length >= maxDistinctEmojis) {
            throw new ConflictException(
              `Blog može imati najviše ${maxDistinctEmojis} različitih reakcija`,
            );
          }
          await this.reactions.insert(post._id, userId, emoji, session);
          await this.reactions.incrementCount(post._id, emoji, 1, session);
        }),
      );
    } catch (error) {
      // reakcija već postoji, a transakcija je poništena
      if (!(error instanceof MongoServerError && error.code === DUPLICATE_KEY)) throw error;
    }
    return this.getState(slug, userId);
  }

  async remove(user: AuthUser, slug: string, emoji: string) {
    const userId = new ObjectId(user.id);
    await this.mongo.client.withSession((session) =>
      session.withTransaction(async () => {
        const post = this.assertFound(await this.reactions.findPost(slug, session));
        if (!(await this.reactions.delete(post._id, userId, emoji, session))) return;
        if (post.reactions[emoji] > 1) {
          await this.reactions.incrementCount(post._id, emoji, -1, session);
        } else {
          await this.reactions.unsetCount(post._id, emoji, session);
        }
      }),
    );
    return this.getState(slug, userId);
  }

  private async getState(slug: string, userId: ObjectId) {
    const post = this.assertFound(await this.reactions.findPost(slug));
    return {
      reactions: post.reactions,
      myReactions: await this.reactions.listEmojis(post._id, userId),
    };
  }

  private assertFound(post: ReactedPost | null): ReactedPost {
    if (!post) throw new NotFoundException('Blog ne postoji');
    return post;
  }
}
