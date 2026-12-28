import { Injectable, OnModuleInit } from '@nestjs/common';
import { Document } from 'mongodb';
import { MongoService } from './mongo.service';
import {
  commentsValidator,
  postRevisionsValidator,
  postsValidator,
  reactionsValidator,
  sessionsValidator,
  usersValidator,
} from './schemas/collections.schema';

@Injectable()
export class MongoSetupService implements OnModuleInit {
  constructor(private readonly mongo: MongoService) {}

  private ready?: Promise<void>;

  onModuleInit(): Promise<void> {
    return this.ensureReady();
  }

  ensureReady(): Promise<void> {
    this.ready ??= this.setup();
    return this.ready;
  }

  private async setup(): Promise<void> {
    await this.setupCollections();
    await this.setupIndexes();
  }

  private async setupCollections(): Promise<void> {
    const validators: Record<string, Document> = {
      users: usersValidator,
      sessions: sessionsValidator,
      posts: postsValidator,
      post_revisions: postRevisionsValidator,
      reactions: reactionsValidator,
      comments: commentsValidator,
    };
    const { db } = this.mongo;
    const existing = new Set(
      (await db.listCollections({}, { nameOnly: true }).toArray()).map((c) => c.name),
    );

    for (const [name, validator] of Object.entries(validators)) {
      const options = { validator, validationLevel: 'strict', validationAction: 'error' };
      if (existing.has(name)) {
        await db.command({ collMod: name, ...options });
      } else {
        await db.createCollection(name, options);
      }
    }
  }

  private async setupIndexes(): Promise<void> {
    const { db } = this.mongo;

    await db
      .collection('users')
      .createIndex({ username: 1 }, { name: 'username_unique', unique: true });
    await db
      .collection('sessions')
      .createIndex({ expiresAt: 1 }, { name: 'expires_ttl', expireAfterSeconds: 0 });

    const posts = db.collection('posts');
    await posts.createIndex({ slug: 1 }, { name: 'slug_unique', unique: true });
    await posts.createIndex(
      { authorId: 1, status: 1, updatedAt: -1 },
      { name: 'author_status_updated' },
    );
    await posts.createIndex(
      { publishedAt: -1, _id: -1 },
      { name: 'published_list', partialFilterExpression: { status: 'published' } },
    );
    await posts.createIndex({ tags: 1, publishedAt: -1 }, { name: 'tags_published' });
    await posts.createIndex({ 'blocks.type': 1 }, { name: 'block_types' });
    await posts.createIndex(
      { title: 'text', tags: 'text', plainText: 'text' },
      {
        name: 'posts_text',
        weights: { title: 10, tags: 5, plainText: 1 },
        default_language: 'none',
      },
    );
    await posts.createIndex(
      { publishAt: 1 },
      { name: 'scheduled_publish', partialFilterExpression: { status: 'scheduled' } },
    );

    await db
      .collection('post_revisions')
      .createIndex({ postId: 1, version: -1 }, { name: 'post_version_unique', unique: true });
    await db
      .collection('reactions')
      .createIndex({ postId: 1, userId: 1, emoji: 1 }, { name: 'reaction_unique', unique: true });
    await db
      .collection('comments')
      .createIndex({ postId: 1, createdAt: -1 }, { name: 'post_comments' });
  }
}
