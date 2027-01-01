import { Injectable } from '@nestjs/common';
import { PostStatus } from '@blog/shared';
import { ClientSession, Collection, ObjectId } from 'mongodb';
import { MongoService } from '../mongo/mongo.service';
import { PostChanges, PostDoc, PostRevisionDoc, PostSummaryDoc } from './post';

@Injectable()
export class PostsRepositoryService {
  private readonly posts: Collection<PostDoc>;
  private readonly revisions: Collection<PostRevisionDoc>;

  constructor(private readonly mongo: MongoService) {
    this.posts = mongo.db.collection<PostDoc>('posts');
    this.revisions = mongo.db.collection<PostRevisionDoc>('post_revisions');
  }

  listByAuthor(authorId: ObjectId, status?: PostStatus): Promise<PostSummaryDoc[]> {
    return this.posts
      .find(status ? { authorId, status } : { authorId })
      .project<PostSummaryDoc>({ blocks: 0, plainText: 0 })
      .sort({ updatedAt: -1 })
      .toArray();
  }

  findByAuthor(_id: ObjectId, authorId: ObjectId): Promise<PostDoc | null> {
    return this.posts.findOne({ _id, authorId });
  }

  async insert(post: PostDoc): Promise<void> {
    await this.posts.insertOne(post);
  }

  async update(
    _id: ObjectId,
    authorId: ObjectId,
    version: number,
    changes: PostChanges,
    session?: ClientSession,
  ): Promise<boolean> {
    const { matchedCount } = await this.posts.updateOne(
      { _id, authorId, version, status: { $ne: 'removed' } },
      { $set: changes, $inc: { version: 1 } },
      { session },
    );
    return matchedCount === 1;
  }

  updateWithRevision(previous: PostDoc, changes: PostChanges): Promise<boolean> {
    const { _id, authorId, version, title, excerpt, tags, coverImageId, blocks } = previous;
    return this.mongo.client.withSession((session) =>
      session.withTransaction(async () => {
        if (!(await this.update(_id, authorId, version, changes, session))) return false;
        await this.revisions.insertOne(
          {
            _id: new ObjectId(),
            postId: _id,
            version,
            savedAt: changes.updatedAt,
            title,
            excerpt,
            tags,
            coverImageId,
            blocks,
            authorId,
          },
          { session },
        );
        return true;
      }),
    );
  }

  async changeStatus(
    expected: Pick<PostDoc, '_id' | 'authorId' | 'status'> & { version?: number },
    changes: Pick<PostDoc, 'status'> & Partial<Pick<PostDoc, 'publishedAt'>>,
  ): Promise<boolean> {
    const { matchedCount } = await this.posts.updateOne(expected, {
      $set: changes,
      $inc: { version: 1 },
    });
    return matchedCount === 1;
  }

  deleteWithRelated(_id: ObjectId, authorId: ObjectId): Promise<boolean> {
    return this.mongo.client.withSession((session) =>
      session.withTransaction(async () => {
        const { deletedCount } = await this.posts.deleteOne({ _id, authorId }, { session });
        if (deletedCount === 0) return false;
        for (const name of ['post_revisions', 'reactions', 'comments']) {
          await this.mongo.db.collection(name).deleteMany({ postId: _id }, { session });
        }
        return true;
      }),
    );
  }
}
