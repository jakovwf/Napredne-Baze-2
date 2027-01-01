import { ObjectId } from 'mongodb';
import { PostDoc } from './post';

// samo ova polja napuštaju bazu na javnim rutama
export const PUBLIC_CARD_PROJECTION = {
  slug: 1,
  title: 1,
  excerpt: 1,
  tags: 1,
  coverImageId: 1,
  authorName: 1,
  publishedAt: 1,
  'stats.readingMinutes': 1,
} as const;

export const PUBLIC_POST_PROJECTION = {
  ...PUBLIC_CARD_PROJECTION,
  authorId: 1,
  blocks: 1,
  reactions: 1,
  commentCount: 1,
} as const;

export type PublicCardDoc = Pick<
  PostDoc,
  '_id' | 'slug' | 'title' | 'excerpt' | 'tags' | 'coverImageId' | 'authorName'
> & { publishedAt: Date; stats: Pick<PostDoc['stats'], 'readingMinutes'> };

export type PublicPostDoc = PublicCardDoc &
  Pick<PostDoc, 'authorId' | 'blocks' | 'reactions' | 'commentCount'>;

export interface PostCursor {
  publishedAt: Date;
  _id: ObjectId;
}

export interface TagCount {
  tag: string;
  count: number;
}

export const CURSOR_PATTERN = /^\d{1,15}_[0-9a-f]{24}$/;

export function formatCursor({ publishedAt, _id }: PostCursor): string {
  return `${publishedAt.getTime()}_${_id.toHexString()}`;
}

export function parseCursor(cursor: string): PostCursor {
  const [time, id] = cursor.split('_');
  return { publishedAt: new Date(Number(time)), _id: new ObjectId(id) };
}
