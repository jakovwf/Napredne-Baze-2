import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuthUser, Block, PostStatus, PublishError, checkForPublish } from '@blog/shared';
import { MongoServerError, ObjectId } from 'mongodb';
import { MediaService } from '../media/media.service';
import { deriveFields } from './derived-fields';
import { CreatePostDto, PostContentDto, UpdatePostDto } from './dto/post.dto';
import { BlockDoc, PostDoc, PostSummaryDoc } from './post';
import { PostsRepositoryService } from './posts-repository.service';
import { slugify, withSlugSuffix } from './slug';

const DUPLICATE_KEY = 11000;

// drajver undefined upisuje kao null, što validator odbija
function toBlockDoc(block: Block): BlockDoc {
  const fields = Object.fromEntries(
    Object.entries(block).filter(([, value]) => value !== undefined),
  ) as unknown as Block;
  return fields.type === 'image' ? { ...fields, fileId: toObjectId(fields.fileId) } : fields;
}

function fromBlockDoc(block: BlockDoc): Block {
  return block.type === 'image' ? { ...block, fileId: block.fileId?.toHexString() ?? null } : block;
}

function toObjectId(id: string | null): ObjectId | null {
  return id === null ? null : new ObjectId(id);
}

function toContent(dto: PostContentDto) {
  return {
    title: dto.title,
    excerpt: dto.excerpt,
    tags: dto.tags,
    coverImageId: toObjectId(dto.coverImageId),
    blocks: dto.blocks.map(toBlockDoc),
    ...deriveFields(dto.blocks),
  };
}

function assertBlocksConsistent(blocks: readonly Block[]): void {
  const errors: string[] = [];
  const ids = new Set<string>();
  for (const block of blocks) {
    if (ids.has(block.id)) errors.push(`Id bloka se ponavlja: ${block.id}`);
    ids.add(block.id);
    if (block.type === 'table' && block.rows.some((row) => row.length !== block.header.length)) {
      errors.push(`Svaki red tabele mora imati isti broj ćelija kao zaglavlje: ${block.id}`);
    }
  }
  if (errors.length > 0) throw new BadRequestException(errors);
}

function assertPublishable(post: { title: string; blocks: readonly Block[] }): void {
  assertNoErrors(checkForPublish(post));
}

function assertNoErrors(errors: PublishError[]): void {
  if (errors.length === 0) return;
  throw new BadRequestException({
    statusCode: 400,
    message: errors.map((error) => error.message),
    errors,
  });
}

function isSlugTaken(error: unknown): boolean {
  return (
    error instanceof MongoServerError &&
    error.code === DUPLICATE_KEY &&
    error.keyPattern?.slug === 1
  );
}

async function withFreeSlug<T>(title: string, save: (slug: string) => Promise<T>): Promise<T> {
  const base = slugify(title);
  for (let number = 1; ; number++) {
    try {
      return await save(number === 1 ? base : withSlugSuffix(base, number));
    } catch (error) {
      if (!isSlugTaken(error)) throw error;
    }
  }
}

function toSummary({ _id, ...post }: PostSummaryDoc) {
  return { id: _id, ...post };
}

function toDetails({ _id, ...post }: PostDoc) {
  return { id: _id, ...post, plainText: undefined, views: undefined };
}

@Injectable()
export class PostsService {
  constructor(
    private readonly posts: PostsRepositoryService,
    private readonly media: MediaService,
  ) {}

  async listMine(user: AuthUser, status?: PostStatus) {
    return (await this.posts.listByAuthor(new ObjectId(user.id), status)).map(toSummary);
  }

  async getMine(user: AuthUser, id: ObjectId) {
    return toDetails(await this.findMine(user, id));
  }

  async create(user: AuthUser, dto: CreatePostDto) {
    assertBlocksConsistent(dto.blocks);
    await this.assertImagesExist(dto);
    const now = new Date();
    const post: Omit<PostDoc, 'slug'> = {
      _id: new ObjectId(),
      ...toContent(dto),
      status: 'draft',
      removedReason: null,
      publishAt: null,
      authorId: new ObjectId(user.id),
      authorName: user.username,
      reactions: {},
      createdAt: now,
      updatedAt: now,
      publishedAt: null,
      version: 1,
      views: 0,
      commentCount: 0,
    };
    return withFreeSlug(dto.title, async (slug) => {
      await this.posts.insert({ ...post, slug });
      return toDetails({ ...post, slug });
    });
  }

  async update(user: AuthUser, id: ObjectId, dto: UpdatePostDto) {
    assertBlocksConsistent(dto.blocks);
    const post = await this.findMine(user, id);
    if (post.status === 'removed') throw new ConflictException('Uklonjen blog ne može da se menja');
    if (post.version !== dto.version) throw this.versionConflict();
    if (post.status !== 'draft') assertPublishable(dto);
    await this.assertImagesExist(dto);

    const content = { ...toContent(dto), updatedAt: new Date() };
    const save = async (slug: string) => {
      const changes = { ...content, slug };
      const updated =
        post.status === 'published'
          ? await this.posts.updateWithRevision(post, changes)
          : await this.posts.update(id, post.authorId, dto.version, changes);
      if (!updated) {
        await this.findMine(user, id);
        throw this.versionConflict();
      }
      return toDetails({ ...post, ...changes, version: dto.version + 1 });
    };
    return post.publishedAt === null ? withFreeSlug(dto.title, save) : save(post.slug);
  }

  async publish(user: AuthUser, id: ObjectId, version: number) {
    const post = await this.findMine(user, id);
    if (post.status !== 'draft') throw new ConflictException('Samo nacrt može da se objavi');
    if (post.version !== version) throw this.versionConflict();
    assertPublishable({ title: post.title, blocks: post.blocks.map(fromBlockDoc) });

    const published = await this.posts.changeStatus(
      { _id: id, authorId: post.authorId, status: 'draft', version },
      { status: 'published', publishedAt: post.publishedAt ?? new Date() },
    );
    const current = await this.getMine(user, id);
    if (!published) throw this.versionConflict();
    return current;
  }

  async unpublish(user: AuthUser, id: ObjectId) {
    const unpublished = await this.posts.changeStatus(
      { _id: id, authorId: new ObjectId(user.id), status: 'published' },
      { status: 'draft' },
    );
    const current = await this.getMine(user, id);
    if (!unpublished) throw new ConflictException('Samo objavljen blog može da se povuče');
    return current;
  }

  async delete(user: AuthUser, id: ObjectId): Promise<void> {
    if (!(await this.posts.deleteWithRelated(id, new ObjectId(user.id)))) throw this.notFound();
  }

  private async findMine(user: AuthUser, id: ObjectId): Promise<PostDoc> {
    const post = await this.posts.findByAuthor(id, new ObjectId(user.id));
    if (!post) throw this.notFound();
    return post;
  }

  private async assertImagesExist({ coverImageId, blocks }: PostContentDto): Promise<void> {
    const images = blocks.flatMap((block) =>
      block.type === 'image' && block.fileId !== null
        ? [{ id: block.id, fileId: block.fileId }]
        : [],
    );
    const fileIds = images.map((image) => image.fileId);
    if (coverImageId !== null) fileIds.push(coverImageId);
    const existing = await this.media.findExistingIds(fileIds);
    const isMissing = (id: string) => !existing.has(id.toLowerCase());

    const errors: PublishError[] = images
      .filter((image) => isMissing(image.fileId))
      .map((image) => ({ blockId: image.id, message: 'Slika ne postoji' }));
    if (coverImageId !== null && isMissing(coverImageId)) {
      errors.push({ field: 'coverImageId', message: 'Naslovna slika ne postoji' });
    }
    assertNoErrors(errors);
  }

  private notFound(): NotFoundException {
    return new NotFoundException('Blog ne postoji');
  }

  private versionConflict(): ConflictException {
    return new ConflictException('Blog je izmenjen u međuvremenu');
  }
}
