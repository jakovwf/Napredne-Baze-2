import { Block } from '@blog/shared';
import { NestExpressApplication } from '@nestjs/platform-express';
import { Db, GridFSBucket, ObjectId } from 'mongodb';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import request from 'supertest';
import { MongoService } from '../src/mongo/mongo.service';
import { createApp } from './support/create-app';
import { PNG_HEADER } from './support/images';

const imageId = new ObjectId();

const paragraph: Block = { id: 'b1', type: 'p', text: 'Tekst' };

const allBlocks: Block[] = [
  { id: 'b1', type: 'h1', text: 'Naslov' },
  { id: 'b2', type: 'h2', text: 'Podnaslov' },
  { id: 'b3', type: 'h3', text: 'Manji naslov' },
  { id: 'b4', type: 'p', text: 'Tekst' },
  { id: 'b5', type: 'ul', items: ['a', 'b'] },
  { id: 'b6', type: 'ol', items: ['a'] },
  { id: 'b7', type: 'quote', text: 'Citat' },
  { id: 'b8', type: 'quote', text: 'Citat', cite: 'Autor' },
  { id: 'b9', type: 'code', lang: 'ts', code: 'const a = 1;' },
  { id: 'b10', type: 'table', header: ['A', 'B'], rows: [['1', '2']] },
  { id: 'b11', type: 'image', fileId: imageId.toHexString(), alt: 'slika', caption: 'opis' },
  { id: 'b12', type: 'image', fileId: null, alt: '' },
  { id: 'b13', type: 'callout', variant: 'tip', text: '❤️'.repeat(500) },
  { id: 'b14', type: 'divider' },
];

describe('moji blogovi', () => {
  let app: NestExpressApplication;
  let db: Db;
  let author: ReturnType<typeof request.agent>;
  let other: ReturnType<typeof request.agent>;

  const register = async (username: string) => {
    const agent = request.agent(app.getHttpServer());
    await agent
      .post('/api/auth/register')
      .send({ username, password: 'lozinka-za-test' })
      .expect(201);
    return agent;
  };
  const create = async (body: object) =>
    (await author.post('/api/my/posts').send(body).expect(201)).body;
  const content = (fields: object = {}) => ({
    title: 'Izmenjen naslov',
    excerpt: '',
    tags: [],
    coverImageId: null,
    blocks: [paragraph],
    version: 1,
    ...fields,
  });
  const publish = (id: string, version: number, agent = author) =>
    agent.post(`/api/my/posts/${id}/publish`).send({ version });
  const unpublish = (id: string, agent = author) => agent.post(`/api/my/posts/${id}/unpublish`);
  const revisionsOf = (id: string) =>
    db
      .collection('post_revisions')
      .find({ postId: new ObjectId(id) })
      .sort({ version: 1 })
      .toArray();
  const patchInDb = (id: string, fields: object) =>
    db.collection('posts').updateOne({ _id: new ObjectId(id) }, { $set: fields });

  beforeAll(async () => {
    app = await createApp();
    db = app.get(MongoService).db;
    const upload = new GridFSBucket(db, { bucketName: 'media' });
    await pipeline(
      Readable.from([PNG_HEADER]),
      upload.openUploadStreamWithId(imageId, 'slika.png'),
    );
    author = await register('autor_blogova');
    other = await register('drugi_korisnik');
  });

  afterAll(async () => {
    await app.close();
  });

  it('bez prijave je 401, a neispravan id 400', async () => {
    await request(app.getHttpServer()).get('/api/my/posts').expect(401);
    await author.get('/api/my/posts/nije-id').expect(400);
  });

  it('upisuje sve tipove blokova i vraća ih neizmenjene', async () => {
    const created = await create({ title: 'Svi blokovi', tags: ['mongodb'], blocks: allBlocks });
    const { body } = await author.get(`/api/my/posts/${created.id}`).expect(200);

    expect(body.blocks).toEqual(allBlocks);
    expect(body).not.toHaveProperty('plainText');
    expect(body).not.toHaveProperty('views');
    expect(body).toMatchObject({ status: 'draft', version: 1, slug: 'svi-blokovi' });
    expect(body.stats).toMatchObject({ blockCount: allBlocks.length, blockTypes: { quote: 2 } });

    const stored = await db.collection('posts').findOne({ _id: new ObjectId(created.id) });
    expect(stored?.blocks[10].fileId).toBeInstanceOf(ObjectId);
  });

  it('nacrt sme da bude nedovršen, a naslov je obavezan', async () => {
    await create({ title: 'Samo naslov' });
    await create({ title: 'Prazna polja', blocks: [{ id: 'b1', type: 'ul', items: [''] }] });
    await author.post('/api/my/posts').send({ title: '  ' }).expect(400);
  });

  it.each<[string, unknown]>([
    ['nepoznat tip', [{ id: 'b1', type: 'video' }]],
    ['tip iz prototipa objekta', [{ id: 'b1', type: 'constructor' }]],
    ['null umesto bloka', [null]],
    ['niz umesto bloka', [[]]],
    ['višak polja', [{ ...paragraph, extra: 1 }]],
    ['polje drugog tipa', [{ id: 'b1', type: 'divider', text: 'x' }]],
    ['predugačak tekst', [{ id: 'b1', type: 'h1', text: 'a'.repeat(201) }]],
    ['null umesto neobaveznog polja', [{ id: 'b1', type: 'quote', text: 'x', cite: null }]],
    ['neispravan id slike', [{ id: 'b1', type: 'image', fileId: 'x', alt: '' }]],
    ['ponovljen id bloka', [paragraph, paragraph]],
    [
      'red tabele kraći od zaglavlja',
      [{ id: 'b1', type: 'table', header: ['A', 'B'], rows: [['1']] }],
    ],
  ])('odbija blok: %s', async (_, blocks) => {
    await author.post('/api/my/posts').send({ title: 'Neispravan', blocks }).expect(400);
  });

  it('nepostojeća slika u bloku ili na naslovnoj daje 400', async () => {
    const missing = new ObjectId().toHexString();
    const image = (id: string, fileId: string) => ({ id, type: 'image', fileId, alt: '' });
    const fields = {
      blocks: [image('b1', imageId.toHexString()), image('b2', missing)],
      coverImageId: missing,
    };
    const errors = [
      { blockId: 'b2', message: expect.any(String) },
      { field: 'coverImageId', message: expect.any(String) },
    ];

    const created = await author.post('/api/my/posts').send({ title: 'Bez slike', ...fields });
    expect(created).toMatchObject({ status: 400, body: { errors } });

    const { id } = await create({ title: 'Ima sliku', coverImageId: imageId.toHexString() });
    const updated = await author.put(`/api/my/posts/${id}`).send(content(fields));
    expect(updated).toMatchObject({ status: 400, body: { errors } });
  });

  it('lista vraća samo moje blogove, bez sadržaja, i filtrira po statusu', async () => {
    const { id } = await create({ title: 'Za listu', blocks: [paragraph] });
    const { body } = await author.get('/api/my/posts?status=draft').expect(200);
    const item = body.find((post: { id: string }) => post.id === id);
    expect(item).toMatchObject({ title: 'Za listu' });
    expect(item).not.toHaveProperty('blocks');
    expect(item).not.toHaveProperty('plainText');
    expect(item).not.toHaveProperty('views');

    expect((await author.get('/api/my/posts?status=published').expect(200)).body).toEqual([]);
    expect((await other.get('/api/my/posts').expect(200)).body).toEqual([]);
    await author.get('/api/my/posts?status=nepoznat').expect(400);
  });

  it('tuđi i nepostojeći blog daju 404 i ostaju netaknuti', async () => {
    const { id } = await create({ title: 'Samo moj' });
    for (const target of [id, new ObjectId().toHexString()]) {
      await other.get(`/api/my/posts/${target}`).expect(404);
      await other.put(`/api/my/posts/${target}`).send(content()).expect(404);
      await other.delete(`/api/my/posts/${target}`).expect(404);
    }
    const { body } = await author.get(`/api/my/posts/${id}`).expect(200);
    expect(body).toMatchObject({ title: 'Samo moj', version: 1 });
  });

  it('od dve istovremene izmene iste verzije prolazi jedna', async () => {
    const { id } = await create({ title: 'Trka' });
    const results = await Promise.all(
      ['Prvi', 'Drugi'].map((title) => author.put(`/api/my/posts/${id}`).send(content({ title }))),
    );
    expect(results.map((result) => result.status).sort()).toEqual([200, 409]);

    const { body } = await author.get(`/api/my/posts/${id}`).expect(200);
    expect(body.version).toBe(2);
    await author.put(`/api/my/posts/${id}`).send(content()).expect(409);
  });

  it('uklonjen blog ne može da se menja', async () => {
    const { id } = await create({ title: 'Uklonjen' });
    await patchInDb(id, { status: 'removed', removedReason: 'razlog' });
    await author.put(`/api/my/posts/${id}`).send(content()).expect(409);
  });

  it('izmena objavljenog bloga prolazi proveru za objavu', async () => {
    const { id } = await create({ title: 'Objavljen', blocks: [paragraph] });
    await publish(id, 1).expect(200);

    const { body } = await author
      .put(`/api/my/posts/${id}`)
      .send(content({ version: 2, blocks: [{ ...paragraph, text: ' ' }] }))
      .expect(400);
    expect(body.errors).toEqual([{ blockId: 'b1', message: expect.any(String) }]);
    await author
      .put(`/api/my/posts/${id}`)
      .send(content({ version: 2 }))
      .expect(200);
  });

  it('izmena objavljenog bloga snima prethodno stanje, a izmena nacrta ne', async () => {
    const { id } = await create({ title: 'Nacrt', blocks: [paragraph] });
    const url = `/api/my/posts/${id}`;
    const fileId = imageId.toHexString();
    const old = {
      title: 'Staro stanje',
      excerpt: 'Stari izvod',
      tags: ['staro'],
      coverImageId: fileId,
      blocks: [{ id: 'b1', type: 'image', fileId, alt: 'slika' }],
    };
    await author.put(url).send(content(old)).expect(200);
    await publish(id, 2).expect(200);
    expect(await revisionsOf(id)).toEqual([]);

    await author
      .put(url)
      .send(content({ version: 3 }))
      .expect(200);
    await author
      .put(url)
      .send(content({ version: 4, title: 'Treće stanje' }))
      .expect(200);

    const [first, second, ...rest] = await revisionsOf(id);
    expect(rest).toEqual([]);
    expect(first).toEqual({
      ...old,
      _id: expect.any(ObjectId),
      postId: new ObjectId(id),
      version: 3,
      savedAt: expect.any(Date),
      coverImageId: new ObjectId(fileId),
      blocks: [{ ...old.blocks[0], fileId: new ObjectId(fileId) }],
      authorId: expect.any(ObjectId),
    });
    expect(second).toMatchObject({ version: 4, title: 'Izmenjen naslov' });
  });

  it('neuspela izmena objavljenog bloga ne ostavlja reviziju', async () => {
    const { id } = await create({ title: 'Bez revizije', blocks: [paragraph] });
    const put = (fields: object) => author.put(`/api/my/posts/${id}`).send(content(fields));
    await publish(id, 1).expect(200);

    await put({ version: 1 }).expect(409);
    await put({ version: 2, blocks: [] }).expect(400);
    expect(await revisionsOf(id)).toEqual([]);

    const results = await Promise.all([put({ version: 2 }), put({ version: 2 })]);
    expect(results.map((result) => result.status).sort()).toEqual([200, 409]);
    expect(await revisionsOf(id)).toHaveLength(1);
  });

  it('ako revizija ne može da se upiše, ni blog se ne menja', async () => {
    const { id } = await create({ title: 'Poništeno', blocks: [paragraph] });
    await publish(id, 1).expect(200);
    await db.collection('post_revisions').insertOne({
      postId: new ObjectId(id),
      version: 2,
      savedAt: new Date(),
      title: 'Zauzeta verzija',
      tags: [],
      blocks: [],
      authorId: new ObjectId(),
    });

    await author
      .put(`/api/my/posts/${id}`)
      .send(content({ version: 2 }))
      .expect(500);
    const { body } = await author.get(`/api/my/posts/${id}`).expect(200);
    expect(body).toMatchObject({ title: 'Poništeno', version: 2 });
  });

  it('objavljuje i povlači blog, a svaki drugi prelaz daje 409', async () => {
    const { id } = await create({ title: 'Prelazi', blocks: allBlocks.slice(0, 11) });
    await unpublish(id).expect(409);

    const published = await publish(id, 1).expect(200);
    expect(published.body).toMatchObject({ status: 'published', version: 2 });
    await publish(id, 2).expect(409);

    const draft = await unpublish(id).expect(200);
    expect(draft.body).toMatchObject({ status: 'draft', version: 3 });

    for (const status of ['scheduled', 'removed']) {
      await patchInDb(id, { status });
      await publish(id, 3).expect(409);
      await unpublish(id).expect(409);
    }
  });

  it('objava traži trenutnu verziju', async () => {
    const { id } = await create({ title: 'Verzija', blocks: [paragraph] });
    await author.post(`/api/my/posts/${id}/publish`).send({}).expect(400);
    await publish(id, 2).expect(409);

    const results = await Promise.all([
      publish(id, 1),
      author.put(`/api/my/posts/${id}`).send(content({ blocks: [] })),
    ]);
    expect(results.map((result) => result.status).sort()).toEqual([200, 409]);
  });

  it('nedovršen nacrt ne može da se objavi', async () => {
    const { id } = await create({
      title: 'Nedovršen',
      blocks: [paragraph, { id: 'b2', type: 'image', fileId: null, alt: '' }],
    });
    const { body } = await publish(id, 1).expect(400);
    expect(body).toMatchObject({
      message: [expect.any(String)],
      errors: [{ blockId: 'b2', message: expect.any(String) }],
    });
    const current = await author.get(`/api/my/posts/${id}`).expect(200);
    expect(current.body).toMatchObject({ status: 'draft', version: 1, publishedAt: null });
  });

  it('tuđi blog ne može da se objavi ni povuče', async () => {
    const { id } = await create({ title: 'Tuđa objava', blocks: [paragraph] });
    await publish(id, 1, other).expect(404);
    await publish(id, 1).expect(200);
    await unpublish(id, other).expect(404);
  });

  it('zauzet slug dobija sufiks, i pri istovremenom kreiranju', async () => {
    await create({ title: 'Isti naslov' });
    const posts = await Promise.all([
      create({ title: 'Isti naslov' }),
      create({ title: 'Isti naslov' }),
    ]);
    expect(posts.map((post) => post.slug).sort()).toEqual(['isti-naslov-2', 'isti-naslov-3']);
  });

  it('slug prati naslov samo do prve objave, a publishedAt se posle ne menja', async () => {
    const { id } = await create({ title: 'Stari naslov' });
    const renamed = await author
      .put(`/api/my/posts/${id}`)
      .send(content({ title: 'Novi naslov' }))
      .expect(200);
    expect(renamed.body).toMatchObject({ slug: 'novi-naslov', version: 2 });

    const first = await publish(id, 2).expect(200);
    expect(first.body.publishedAt).toEqual(expect.any(String));
    await unpublish(id).expect(200);

    const locked = await author
      .put(`/api/my/posts/${id}`)
      .send(content({ title: 'Treći naslov', version: 4 }))
      .expect(200);
    expect(locked.body).toMatchObject({ title: 'Treći naslov', slug: 'novi-naslov', version: 5 });

    const second = await publish(id, 5).expect(200);
    expect(second.body).toMatchObject({
      slug: 'novi-naslov',
      publishedAt: first.body.publishedAt,
    });
  });

  it('brisanje uklanja i revizije, reakcije i komentare samo tog bloga', async () => {
    const { id } = await create({ title: 'Za brisanje' });
    const createdAt = new Date();
    const userId = new ObjectId();
    const addRelated = async (postId: ObjectId) => {
      await db.collection('post_revisions').insertOne({
        postId,
        version: 1,
        savedAt: createdAt,
        title: 'Stara',
        tags: [],
        blocks: [],
        authorId: userId,
      });
      await db.collection('reactions').insertOne({ postId, userId, emoji: '👍', createdAt });
      await db
        .collection('comments')
        .insertOne({ postId, authorId: userId, authorName: 'neko', text: 'Komentar', createdAt });
    };
    const countRelated = (postId: ObjectId) =>
      Promise.all(
        ['post_revisions', 'reactions', 'comments'].map((name) =>
          db.collection(name).countDocuments({ postId }),
        ),
      );
    const postId = new ObjectId(id);
    const otherPostId = new ObjectId();
    await addRelated(postId);
    await addRelated(otherPostId);

    await other.delete(`/api/my/posts/${id}`).expect(404);
    expect(await countRelated(postId)).toEqual([1, 1, 1]);

    await author.delete(`/api/my/posts/${id}`).expect(204);
    await author.get(`/api/my/posts/${id}`).expect(404);
    expect(await countRelated(postId)).toEqual([0, 0, 0]);
    expect(await countRelated(otherPostId)).toEqual([1, 1, 1]);
  });
});
