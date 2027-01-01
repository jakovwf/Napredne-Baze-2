import { Injectable } from '@nestjs/common';
import { PostStatus } from '@blog/shared';
import { ClientSession, Collection, Filter, ObjectId } from 'mongodb';
import { MongoService } from '../mongo/mongo.service';
import { PostChanges, PostDoc, PostRevisionDoc, PostSummaryDoc } from './post';
import {
  PostCursor,
  PUBLIC_CARD_PROJECTION,
  PUBLIC_POST_PROJECTION,
  PublicCardDoc,
  PublicPostDoc,
  TagCount,
} from './public-post';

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
      .project<PostSummaryDoc>({ blocks: 0, plainText: 0, views: 0 })
      .sort({ updatedAt: -1 })
      .toArray();
  }

  listPublished(
    { tag, authorId }: { tag?: string; authorId?: ObjectId },
    before: PostCursor | null,
    limit: number,
  ): Promise<PublicCardDoc[]> {
    const filter: Filter<PostDoc> = { status: 'published' };
    if (tag !== undefined) filter.tags = tag;
    if (authorId !== undefined) filter.authorId = authorId;
    if (before) {
      // $lte daje granicu za indeks, a $or razdvaja blogove objavljene u istom trenutku
      filter.publishedAt = { $lte: before.publishedAt };
      filter.$or = [{ publishedAt: { $lt: before.publishedAt } }, { _id: { $lt: before._id } }];
    }
    return this.posts
      .find(filter)
      .project<PublicCardDoc>(PUBLIC_CARD_PROJECTION)
      .sort({ publishedAt: -1, _id: -1 })
      .limit(limit)
      .toArray();
  }

  async searchPublished(
    text: string,
    skip: number,
    limit: number,
  ): Promise<{ posts: PublicCardDoc[]; total: number }> {
    const filter: Filter<PostDoc> = { status: 'published', $text: { $search: text } };
    const [posts, total] = await Promise.all([
      this.posts
        .find(filter)
        .project<PublicCardDoc>(PUBLIC_CARD_PROJECTION)
        .sort({ score: { $meta: 'textScore' }, _id: -1 })
        .skip(skip)
        .limit(limit)
        .toArray(),
      this.posts.countDocuments(filter),
    ]);
    return { posts, total };
  }

  listRelated(_id: ObjectId, tags: string[], limit: number): Promise<PublicCardDoc[]> {
    return this.posts
      .aggregate<PublicCardDoc>([
        { $match: { status: 'published', tags: { $in: tags }, _id: { $ne: _id } } },
        { $addFields: { sharedTags: { $size: { $setIntersection: ['$tags', tags] } } } },
        { $sort: { sharedTags: -1, publishedAt: -1, _id: -1 } },
        { $limit: limit },
        { $project: PUBLIC_CARD_PROJECTION },
      ])
      .toArray();
  }

  findPublishedBySlug(slug: string): Promise<PublicPostDoc | null> {
    return this.posts.findOne<PublicPostDoc>(
      { slug, status: 'published' },
      { projection: PUBLIC_POST_PROJECTION },
    );
  }

  async incrementViews(_id: ObjectId): Promise<void> {
    await this.posts.updateOne({ _id, status: 'published' }, { $inc: { views: 1 } });
  }

  countPublishedTags(): Promise<TagCount[]> {
    return this.posts
      .aggregate<TagCount>([
        { $match: { status: 'published' } },
        { $unwind: '$tags' },
        { $group: { _id: '$tags', count: { $sum: 1 } } },
        { $sort: { count: -1, _id: 1 } },
        { $project: { _id: 0, tag: '$_id', count: 1 } },
      ])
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
