import { NestExpressApplication } from '@nestjs/platform-express';
import { Db, ObjectId } from 'mongodb';
import request from 'supertest';
import { MongoService } from '../src/mongo/mongo.service';
import { createApp } from './support/create-app';

const AUTHOR = 'javni_autor';
const READER = 'javni_citalac';

describe('javno čitanje', () => {
  let app: NestExpressApplication;
  let db: Db;
  let author: ReturnType<typeof request.agent>;
  let reader: ReturnType<typeof request.agent>;

  const guest = () => request(app.getHttpServer());
  const register = async (username: string) => {
    const agent = request.agent(app.getHttpServer());
    await agent
      .post('/api/auth/register')
      .send({ username, password: 'lozinka-za-test' })
      .expect(201);
    return agent;
  };
  const create = async (title: string, tags: string[] = []) =>
    (
      await author
        .post('/api/my/posts')
        .send({ title, tags, blocks: [{ id: 'b1', type: 'p', text: 'Tekst' }] })
        .expect(201)
    ).body as { id: string; slug: string };
  const createPublished = async (title: string, tags: string[] = []) => {
    const post = await create(title, tags);
    await author.post(`/api/my/posts/${post.id}/publish`).send({ version: 1 }).expect(200);
    return post;
  };
  const stored = (id: string) => db.collection('posts').findOne({ _id: new ObjectId(id) });
  const patchInDb = (id: string, fields: object) =>
    db.collection('posts').updateOne({ _id: new ObjectId(id) }, { $set: fields });
  const slugs = (posts: { slug: string }[]) => posts.map((post) => post.slug);
  const readAllPages = async (query: object) => {
    const pages: string[][] = [];
    let before: string | null = null;
    do {
      const { body } = await guest()
        .get('/api/posts')
        .query(before === null ? query : { ...query, before })
        .expect(200);
      pages.push(slugs(body.posts));
      before = body.nextCursor;
    } while (before && pages.length < 50);
    return pages;
  };

  beforeAll(async () => {
    app = await createApp();
    db = app.get(MongoService).db;
    author = await register(AUTHOR);
    reader = await register(READER);
  });

  afterAll(async () => {
    await app.close();
  });

  it('nacrt, povučen i uklonjen blog se ne vide ni u listi, ni po slug-u, ni u tagovima', async () => {
    const tags = ['vidljivost'];
    const visible = await createPublished('Vidljiv', tags);
    const draft = await create('Nevidljiv nacrt', tags);
    const withdrawn = await createPublished('Povučen', tags);
    await author.post(`/api/my/posts/${withdrawn.id}/unpublish`).expect(200);
    const removed = await createPublished('Uklonjen', tags);
    await patchInDb(removed.id, { status: 'removed', removedReason: 'razlog' });

    for (const agent of [guest(), author]) {
      const { body } = await agent.get('/api/posts').query({ tag: 'vidljivost' }).expect(200);
      expect(slugs(body.posts)).toEqual([visible.slug]);
    }
    for (const { id, slug } of [draft, withdrawn, removed]) {
      await guest().get(`/api/posts/${slug}`).expect(404);
      await author.get(`/api/posts/${slug}`).expect(404);
      expect((await stored(id))?.views).toBe(0);
    }
    await guest().get('/api/posts/ne-postoji').expect(404);

    const { body: counts } = await guest().get('/api/tags').expect(200);
    expect(counts).toContainEqual({ tag: 'vidljivost', count: 1 });
  });

  it('straničenje ne duplira i ne preskače blogove sa istim publishedAt', async () => {
    const same = new Date('2026-05-05T10:00:00Z').getTime();
    const times = [same + 1, same, same, same, same, same, same - 1];
    const ids: string[] = [];
    const bySlug = new Map<string, string>();
    for (const [i, time] of times.entries()) {
      const post = await createPublished(`Strana ${i}`, ['strane']);
      ids.push(post.id);
      bySlug.set(post.id, post.slug);
      await patchInDb(post.id, { publishedAt: new Date(time) });
    }
    const [newest, ...rest] = ids;
    const oldest = rest.pop() as string;
    const expected = [newest, ...rest.reverse(), oldest].map((id) => bySlug.get(id));

    const pages = await readAllPages({ tag: 'strane', limit: 2 });
    expect(pages.map((page) => page.length)).toEqual([2, 2, 2, 1]);
    expect(pages.flat()).toEqual(expected);
    expect(await readAllPages({ tag: 'strane', limit: 7 })).toEqual([expected]);

    const all = (await readAllPages({ limit: 3 })).flat();
    expect(new Set(all).size).toBe(all.length);
    expect(all.filter((slug) => expected.includes(slug))).toEqual(expected);
  });

  it('filtrira po tagu i autoru', async () => {
    const both = await createPublished('Oba taga', ['filter-a', 'filter-b']);
    const one = await createPublished('Jedan tag', ['filter-a']);

    expect(await readAllPages({ tag: 'filter-a' })).toEqual([[one.slug, both.slug]]);
    expect(await readAllPages({ tag: 'filter-b' })).toEqual([[both.slug]]);
    expect(await readAllPages({ tag: 'filter' })).toEqual([[]]);
    expect(await readAllPages({ tag: 'filter-b', author: AUTHOR.toUpperCase() })).toEqual([
      [both.slug],
    ]);
    expect(await readAllPages({ tag: 'filter-b', author: READER })).toEqual([[]]);
    expect(await readAllPages({ author: 'nema_takvog' })).toEqual([[]]);

    const { body } = await guest().get('/api/tags').expect(200);
    expect(body).toContainEqual({ tag: 'filter-a', count: 2 });
    expect(body).toContainEqual({ tag: 'filter-b', count: 1 });
  });

  it.each([
    'limit=0',
    'limit=51',
    'limit=x',
    'before=x',
    'before=1_x',
    'tag=Ž',
    'tag=a&tag=b',
    'author=a&author=b',
  ])('odbija neispravan upit %s', async (query) => {
    await guest()
      .get(`/api/posts?${encodeURI(query)}`)
      .expect(400);
  });

  it('broji preglede gosta i drugog korisnika, ali ne i autora', async () => {
    const { id, slug } = await createPublished('Pregledi');
    const before = await stored(id);

    await guest().get(`/api/posts/${slug}`).expect(200);
    await reader.get(`/api/posts/${slug}`).expect(200);
    await author.get(`/api/posts/${slug}`).expect(200);

    expect(await stored(id)).toEqual({ ...before, views: 2 });
  });

  it('vraća brojače svima, a moje reakcije samo prijavljenom', async () => {
    const { id, slug } = await createPublished('Reakcije');
    await patchInDb(id, { reactions: { '👍': 2, '🔥': 1 } });
    const userId = async (username: string) =>
      (await db.collection('users').findOne({ username }))?._id;
    const reaction = { postId: new ObjectId(id), createdAt: new Date() };
    await db.collection('reactions').insertMany([
      { ...reaction, userId: await userId(READER), emoji: '👍' },
      { ...reaction, userId: await userId(AUTHOR), emoji: '👍' },
      { ...reaction, userId: await userId(AUTHOR), emoji: '🔥' },
    ]);

    const { body: forReader } = await reader.get(`/api/posts/${slug}`).expect(200);
    expect(forReader.reactions).toEqual({ '👍': 2, '🔥': 1 });
    expect(forReader.myReactions).toEqual(['👍']);
    const { body: forGuest } = await guest().get(`/api/posts/${slug}`).expect(200);
    expect(forGuest.reactions).toEqual({ '👍': 2, '🔥': 1 });
    expect(forGuest).not.toHaveProperty('myReactions');
  });

  it('odgovori sadrže samo javna polja', async () => {
    const { slug } = await createPublished('Javna polja', ['javna-polja']);
    const card = [
      'authorName',
      'coverImageId',
      'excerpt',
      'publishedAt',
      'readingMinutes',
      'slug',
      'tags',
      'title',
    ];

    const { body: list } = await guest().get('/api/posts').query({ tag: 'javna-polja' });
    expect(Object.keys(list.posts[0]).sort()).toEqual(card);
    const { body: post } = await guest().get(`/api/posts/${slug}`);
    expect(Object.keys(post).sort()).toEqual(
      [...card, 'blocks', 'commentCount', 'reactions'].sort(),
    );
  });
});
