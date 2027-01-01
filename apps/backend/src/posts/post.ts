import { Block, ImageBlock, PostStatus } from '@blog/shared';
import { ObjectId } from 'mongodb';
import { PostStats } from './derived-fields';

export type BlockDoc =
  Exclude<Block, ImageBlock> | (Omit<ImageBlock, 'fileId'> & { fileId: ObjectId | null });

export interface PostDoc {
  _id: ObjectId;
  slug: string;
  title: string;
  excerpt: string;
  status: PostStatus;
  removedReason: string | null;
  publishAt: Date | null;
  tags: string[];
  coverImageId: ObjectId | null;
  blocks: BlockDoc[];
  plainText: string;
  stats: PostStats;
  authorId: ObjectId;
  authorName: string;
  reactions: Record<string, number>;
  createdAt: Date;
  updatedAt: Date;
  publishedAt: Date | null;
  version: number;
  views: number;
  commentCount: number;
}

export interface PostRevisionDoc extends Pick<
  PostDoc,
  'title' | 'excerpt' | 'tags' | 'coverImageId' | 'blocks' | 'authorId' | 'version'
> {
  _id: ObjectId;
  postId: ObjectId;
  savedAt: Date;
}

export type PostSummaryDoc = Omit<PostDoc, 'blocks' | 'plainText' | 'views'>;
export type PostChanges = Pick<
  PostDoc,
  | 'slug'
  | 'title'
  | 'excerpt'
  | 'tags'
  | 'coverImageId'
  | 'blocks'
  | 'plainText'
  | 'stats'
  | 'updatedAt'
>;
