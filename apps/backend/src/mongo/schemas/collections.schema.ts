import { LIMITS, POST_STATUSES, USER_ROLES } from '@blog/shared';
import { blocksSchema } from './block.schema';

type Schema = Record<string, unknown>;

const objectId = { bsonType: 'objectId' };
const date = { bsonType: 'date' };
const count = { bsonType: ['int', 'long'], minimum: 0 };
const str = (maxLength: number, minLength = 0): Schema => ({
  bsonType: 'string',
  minLength,
  maxLength,
});

function object(properties: Schema, required: string[]): Schema {
  return {
    $jsonSchema: {
      bsonType: 'object',
      required: ['_id', ...required],
      additionalProperties: false,
      properties: { _id: objectId, ...properties },
    },
  };
}

const tags: Schema = {
  bsonType: 'array',
  maxItems: LIMITS.tags.maxCount,
  items: {
    bsonType: 'string',
    minLength: 1,
    maxLength: LIMITS.tags.maxLength,
    pattern: LIMITS.tags.pattern.source,
  },
};

export const usersValidator = object(
  {
    username: {
      bsonType: 'string',
      minLength: LIMITS.username.min,
      maxLength: LIMITS.username.max,
      pattern: LIMITS.username.pattern.source,
    },
    passwordHash: { bsonType: 'string', minLength: 1 },
    role: { enum: [...USER_ROLES] },
    disabled: { bsonType: 'bool' },
    createdAt: date,
  },
  ['username', 'passwordHash', 'role', 'disabled', 'createdAt'],
);

export const sessionsValidator: Schema = {
  $jsonSchema: {
    bsonType: 'object',
    required: ['_id', 'userId', 'createdAt', 'expiresAt'],
    additionalProperties: false,
    properties: {
      _id: { bsonType: 'string', minLength: 1 },
      userId: objectId,
      createdAt: date,
      expiresAt: date,
    },
  },
};

export const postsValidator = object(
  {
    slug: {
      bsonType: 'string',
      minLength: 1,
      maxLength: LIMITS.slug.max,
      pattern: '^[a-z0-9]+(-[a-z0-9]+)*$',
    },
    title: str(LIMITS.title.max, 1),
    excerpt: str(LIMITS.excerpt.max),
    status: { enum: [...POST_STATUSES] },
    removedReason: { bsonType: ['string', 'null'], maxLength: LIMITS.removedReason.max },
    publishAt: { bsonType: ['date', 'null'] },
    tags,
    coverImageId: { bsonType: ['objectId', 'null'] },
    blocks: blocksSchema,
    plainText: { bsonType: 'string' },
    stats: {
      bsonType: 'object',
      required: ['blockCount', 'wordCount', 'readingMinutes', 'blockTypes'],
      additionalProperties: false,
      properties: {
        blockCount: count,
        wordCount: count,
        readingMinutes: { bsonType: ['int', 'long'], minimum: 1 },
        blockTypes: {
          bsonType: 'object',
          additionalProperties: { bsonType: ['int', 'long'], minimum: 1 },
        },
      },
    },
    authorId: objectId,
    authorName: { bsonType: 'string', minLength: 1 },
    reactions: {
      bsonType: 'object',
      maxProperties: LIMITS.reactions.maxDistinctEmojis,
      additionalProperties: { bsonType: ['int', 'long'], minimum: 1 },
    },
    createdAt: date,
    updatedAt: date,
    publishedAt: { bsonType: ['date', 'null'] },
    version: { bsonType: ['int', 'long'], minimum: 1 },
    views: count,
    commentCount: count,
  },
  [
    'slug',
    'title',
    'status',
    'tags',
    'blocks',
    'plainText',
    'stats',
    'authorId',
    'authorName',
    'reactions',
    'createdAt',
    'updatedAt',
    'version',
    'views',
    'commentCount',
  ],
);

export const postRevisionsValidator = object(
  {
    postId: objectId,
    version: { bsonType: ['int', 'long'], minimum: 1 },
    savedAt: date,
    title: str(LIMITS.title.max, 1),
    excerpt: str(LIMITS.excerpt.max),
    tags,
    coverImageId: { bsonType: ['objectId', 'null'] },
    blocks: blocksSchema,
    authorId: objectId,
  },
  ['postId', 'version', 'savedAt', 'title', 'tags', 'blocks', 'authorId'],
);

export const reactionsValidator = object(
  {
    postId: objectId,
    userId: objectId,
    emoji: { bsonType: 'string', minLength: 1, maxLength: 32 },
    createdAt: date,
  },
  ['postId', 'userId', 'emoji', 'createdAt'],
);

export const commentsValidator = object(
  {
    postId: objectId,
    authorId: objectId,
    authorName: { bsonType: 'string', minLength: 1 },
    text: str(LIMITS.comment.max, LIMITS.comment.min),
    createdAt: date,
  },
  ['postId', 'authorId', 'authorName', 'text', 'createdAt'],
);
