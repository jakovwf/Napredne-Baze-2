import { Block } from '@blog/shared';

export interface PublicPostCard {
  slug: string;
  title: string;
  excerpt: string;
  tags: string[];
  coverImageId: string | null;
  authorName: string;
  publishedAt: string;
  readingMinutes: number;
}

export interface PublicPost extends PublicPostCard {
  blocks: Block[];
}

export interface PublicPostsPage {
  posts: PublicPostCard[];
  nextCursor: string | null;
}

export interface SearchResult {
  posts: PublicPostCard[];
  total: number;
}

export interface TagCount {
  tag: string;
  count: number;
}
