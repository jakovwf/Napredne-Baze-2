import { NestExpressApplication } from '@nestjs/platform-express';
import { Collection, Document, ObjectId } from 'mongodb';
import { MongoSetupService } from '../src/mongo/mongo-setup.service';
import { MongoService } from '../src/mongo/mongo.service';
import { createApp } from './support/create-app';

const VALIDATION_FAILED = 121;

function post(blocks: Document[], slug: string): Document {
  const now = new Date();
  return {
    slug,
    title: 'Naslov',
    status: 'draft',
    tags: ['mongodb'],
    blocks,
    plainText: '',
    stats: { blockCount: blocks.length, wordCount: 0, readingMinutes: 1, blockTypes: {} },
    authorId: new ObjectId(),
    authorName: 'marija',
    reactions: {},
    createdAt: now,
    updatedAt: now,
    version: 1,
    views: 0,
    commentCount: 0,
  };
}

const validBlocks: Record<string, Document> = {
  h1: { id: 'b1', type: 'h1', text: 'Naslov' },
  h2: { id: 'b1', type: 'h2', text: 'Podnaslov' },
  h3: { id: 'b1', type: 'h3', text: 'Manji naslov' },
  p: { id: 'b1', type: 'p', text: 'Tekst' },
  ul: { id: 'b1', type: 'ul', items: ['a', 'b'] },
  ol: { id: 'b1', type: 'ol', items: ['a', 'b'] },
  quote: { id: 'b1', type: 'quote', text: 'Citat', cite: 'Autor' },
  code: { id: 'b1', type: 'code', lang: 'ts', code: 'const a = 1;' },
  table: { id: 'b1', type: 'table', header: ['A', 'B'], rows: [['1', '2']] },
  image: { id: 'b1', type: 'image', fileId: new ObjectId(), alt: 'slika', caption: 'opis' },
  callout: { id: 'b1', type: 'callout', variant: 'tip', text: 'Savet' },
  divider: { id: 'b1', type: 'divider' },
};

describe('mongo setup i $jsonSchema validator', () => {
  let app: NestExpressApplication;
  let mongo: MongoService;
  let posts: Collection<Document>;
  let counter = 0;
  const slug = () => `blok-${++counter}`;

  beforeAll(async () => {
    app = await createApp();
    mongo = app.get(MongoService);
    posts = mongo.db.collection('posts');
  });

  afterAll(async () => {
    await posts.deleteMany({});
    await app.close();
  });

  it.each(Object.keys(validBlocks))('prihvata ispravan blok tipa %s', async (type) => {
    await expect(posts.insertOne(post([validBlocks[type]], slug()))).resolves.toBeDefined();
  });

  it('prihvata nedovršen nacrt sa praznim poljima i slikom bez fajla', async () => {
    const draft = post(
      [
        { id: 'b1', type: 'p', text: '' },
        { id: 'b2', type: 'ul', items: [''] },
        { id: 'b3', type: 'image', fileId: null, alt: '' },
        { id: 'b4', type: 'table', header: [''], rows: [] },
      ],
      slug(),
    );
    await expect(posts.insertOne(draft)).resolves.toBeDefined();
  });

  it('odbija blok nepoznatog tipa', async () => {
    const insert = posts.insertOne(post([{ id: 'b1', type: 'video', text: 'x' }], slug()));
    await expect(insert).rejects.toMatchObject({ code: VALIDATION_FAILED });
  });

  it('odbija blok sa viškom polja', async () => {
    const insert = posts.insertOne(post([{ ...validBlocks['p'], extra: 1 }], slug()));
    await expect(insert).rejects.toMatchObject({ code: VALIDATION_FAILED });
  });

  it('odbija reakciju sa brojem 0', async () => {
    const doc = { ...post([], slug()), reactions: { '👍': 0 } };
    await expect(posts.insertOne(doc)).rejects.toMatchObject({ code: VALIDATION_FAILED });
  });

  it('ponovni start MongoSetupService ne greši i čuva validatore', async () => {
    await expect(new MongoSetupService(mongo).onModuleInit()).resolves.toBeUndefined();

    const [info] = await mongo.db.listCollections({ name: 'posts' }, { nameOnly: false }).toArray();
    expect(info.options).toMatchObject({ validationLevel: 'strict', validationAction: 'error' });
    const indexes = (await posts.indexes()).map((index) => index.name);
    expect(indexes).toEqual(
      expect.arrayContaining(['slug_unique', 'posts_text', 'published_list']),
    );
  });
});
