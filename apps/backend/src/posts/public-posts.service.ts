import { Injectable, NotFoundException } from '@nestjs/common';
import { AuthUser } from '@blog/shared';
import { ObjectId } from 'mongodb';
import { ReactionsRepositoryService } from '../reactions/reactions-repository.service';
import { UsersService } from '../users/users.service';
import { ListPublicPostsDto } from './dto/public-posts.dto';
import { PostsRepositoryService } from './posts-repository.service';
import { formatCursor, parseCursor, PublicCardDoc, TagCount } from './public-post';

function toCard(post: PublicCardDoc) {
  return {
    slug: post.slug,
    title: post.title,
    excerpt: post.excerpt,
    tags: post.tags,
    coverImageId: post.coverImageId,
    authorName: post.authorName,
    publishedAt: post.publishedAt,
    readingMinutes: post.stats.readingMinutes,
  };
}

@Injectable()
export class PublicPostsService {
  constructor(
    private readonly posts: PostsRepositoryService,
    private readonly users: UsersService,
    private readonly reactions: ReactionsRepositoryService,
  ) {}

  async list({ before, limit, tag, author }: ListPublicPostsDto) {
    let authorId: ObjectId | undefined;
    if (author !== undefined) {
      authorId = (await this.users.findByUsername(author))?._id;
      if (!authorId) return { posts: [], nextCursor: null };
    }

    // jedan blog više od traženog pokazuje da li postoji sledeća strana
    const found = await this.posts.listPublished(
      { tag, authorId },
      before === undefined ? null : parseCursor(before),
      limit + 1,
    );
    const page = found.slice(0, limit);
    return {
      posts: page.map(toCard),
      nextCursor: found.length > limit ? formatCursor(page[page.length - 1]) : null,
    };
  }

  async get(slug: string, user?: AuthUser) {
    const post = await this.posts.findPublishedBySlug(slug);
    if (!post) throw new NotFoundException('Blog ne postoji');

    const userId = user && new ObjectId(user.id);
    const [myReactions] = await Promise.all([
      userId && this.reactions.listEmojis(post._id, userId),
      userId?.equals(post.authorId) ? undefined : this.posts.incrementViews(post._id),
    ]);
    return {
      ...toCard(post),
      blocks: post.blocks,
      reactions: post.reactions,
      commentCount: post.commentCount,
      ...(myReactions && { myReactions }),
    };
  }

  listTags(): Promise<TagCount[]> {
    return this.posts.countPublishedTags();
  }
}
