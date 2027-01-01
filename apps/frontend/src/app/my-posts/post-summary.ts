import { Block, PostStatus } from '@blog/shared';

export interface PostSummary {
  id: string;
  slug: string;
  title: string;
  status: PostStatus;
  removedReason: string | null;
  updatedAt: string;
  version: number;
}

export interface PostDetails extends PostSummary {
  excerpt: string;
  tags: string[];
  coverImageId: string | null;
  blocks: Block[];
}

export type PostContent = Pick<
  PostDetails,
  'title' | 'excerpt' | 'tags' | 'coverImageId' | 'blocks'
>;

export const STATUS_LABELS: Record<PostStatus, string> = {
  draft: 'Nacrt',
  scheduled: 'Zakazan',
  published: 'Objavljen',
  removed: 'Uklonjen',
};
