import { LIMITS } from '@blog/shared';
import { NestExpressApplication } from '@nestjs/platform-express';
import { Db, ObjectId } from 'mongodb';
import request from 'supertest';
import { MongoService } from '../src/mongo/mongo.service';
import { createApp } from './support/create-app';

const MAX = LIMITS.reactions.maxDistinctEmojis;
const emojis = Array.from({ length: MAX + 10 }, (_, i) => String.fromCodePoint(0x1f600 + i));

type Agent = ReturnType<typeof request.agent>;

describe('reakcije', () => {
  let app: NestExpressApplication;
  let db: Db;
  let author: Agent;
  let reader: Agent;
  let post: { id: string; slug: string };
  let titles = 0;

  const register = async (username: string): Promise<Agent> => {
    const agent = request.agent(app.getHttpServer());
    await agent
      .post('/api/auth/register')
      .send({ username, password: 'lozinka-za-test' })
      .expect(201);
    return agent;
  };
  const url = (emoji: string, slug = post.slug) =>
    `/api/posts/${slug}/reactions/${encodeURIComponent(emoji)}`;
  const add = (agent: Agent, emoji: string) => agent.put(url(emoji));
  const remove = (agent: Agent, emoji: string) => agent.delete(url(emoji));
  const stored = () => db.collection('posts').findOne({ _id: new ObjectId(post.id) });
  const seedReactions = async (list: string[]) => {
    for (const emoji of list) await add(author, emoji).expect(200);
  };

  beforeAll(async () => {
    app = await createApp();
    db = app.get(MongoService).db;
    author = await register('autor_reakcija');
    reader = await register('citalac_reakcija');
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    const { body } = await author
      .post('/api/my/posts')
      .send({ title: `Reakcije ${titles++}`, blocks: [{ id: 'b1', type: 'p', text: 'Tekst' }] })
      .expect(201);
    post = body;
    await author.post(`/api/my/posts/${post.id}/publish`).send({ version: 1 }).expect(200);
  });

  afterEach(async () => {
    const counted = await db
      .collection('reactions')
      .aggregate([
        { $match: { postId: new ObjectId(post.id) } },
        { $group: { _id: '$emoji', count: { $sum: 1 } } },
      ])
      .toArray();
    expect((await stored())?.reactions).toEqual(
      Object.fromEntries(counted.map(({ _id, count }) => [_id, count])),
    );
  });

  it('dodaje reakcije i menja samo brojače u blogu', async () => {
    const before = await stored();
    const { body: first } = await add(author, '👍').expect(200);
    expect(first).toEqual({ reactions: { '👍': 1 }, myReactions: ['👍'] });

    await add(reader, '👍').expect(200);
    const { body } = await add(reader, '1️⃣').expect(200);
    expect(body.reactions).toEqual({ '👍': 2, '1️⃣': 1 });
    expect(body.myReactions.sort()).toEqual(['1️⃣', '👍'].sort());
    expect(await stored()).toEqual({ ...before, reactions: { '👍': 2, '1️⃣': 1 } });
  });

  it('ponovljeno dodavanje ne menja brojač', async () => {
    await add(reader, '🔥').expect(200);
    const { body } = await add(reader, '🔥').expect(200);
    expect(body).toEqual({ reactions: { '🔥': 1 }, myReactions: ['🔥'] });
  });

  it('uklanja do nule, a nepostojeća reakcija ne menja ništa', async () => {
    await add(author, '🔥').expect(200);
    await add(reader, '🔥').expect(200);

    const { body: one } = await remove(reader, '🔥').expect(200);
    expect(one).toEqual({ reactions: { '🔥': 1 }, myReactions: [] });
    const { body: again } = await remove(reader, '🔥').expect(200);
    expect(again).toEqual(one);
    const { body: none } = await remove(author, '🔥').expect(200);
    expect(none).toEqual({ reactions: {}, myReactions: [] });
  });

  it('❤ i ❤️ su ista reakcija', async () => {
    await add(author, '\u2764').expect(200);
    await add(author, '\u2764\uFE0F').expect(200);
    const { body } = await add(reader, '\u2764').expect(200);
    expect(body).toEqual({ reactions: { '\u2764\uFE0F': 2 }, myReactions: ['\u2764\uFE0F'] });

    await remove(author, '\u2764').expect(200);
    expect((await stored())?.reactions).toEqual({ '\u2764\uFE0F': 1 });
  });

  it('dva korisnika istovremeno daju i uklanjaju isti emoji', async () => {
    for (let i = 0; i < 5; i++) {
      const added = await Promise.all([add(author, '🎉'), add(reader, '🎉')]);
      expect(added.map(({ status }) => status)).toEqual([200, 200]);
      expect((await stored())?.reactions).toEqual({ '🎉': 2 });

      const removed = await Promise.all([remove(author, '🎉'), remove(reader, '🎉')]);
      expect(removed.map(({ status }) => status)).toEqual([200, 200]);
      expect((await stored())?.reactions).toEqual({});
    }
  });

  it('isti korisnik istovremeno isti emoji broji se jednom', async () => {
    const added = await Promise.all(Array.from({ length: 8 }, () => add(reader, '🚀')));
    expect(added.map(({ status }) => status)).toEqual(Array(8).fill(200));
    expect((await stored())?.reactions).toEqual({ '🚀': 1 });

    const removed = await Promise.all(Array.from({ length: 8 }, () => remove(reader, '🚀')));
    expect(removed.map(({ status }) => status)).toEqual(Array(8).fill(200));
    expect((await stored())?.reactions).toEqual({});
  });

  it('novi emoji preko granice je 409, a na postojeće može i dalje', async () => {
    await seedReactions(emojis.slice(0, MAX));
    await add(reader, emojis[MAX]).expect(409);
    await add(reader, emojis[0]).expect(200);

    await remove(author, emojis[1]).expect(200);
    await add(reader, emojis[MAX]).expect(200);
    expect(Object.keys((await stored())?.reactions)).toHaveLength(MAX);
  });

  it('granica drži i kod istovremenih zahteva', async () => {
    await seedReactions(emojis.slice(0, MAX - 3));
    const results = await Promise.all(
      emojis.slice(MAX - 3, MAX + 7).map((emoji, i) => add(i % 2 ? author : reader, emoji)),
    );
    const statuses = results.map(({ status }) => status).sort();
    expect(statuses).toEqual([...Array(3).fill(200), ...Array(7).fill(409)]);
    expect(Object.keys((await stored())?.reactions)).toHaveLength(MAX);
  });

  it('gost dobija 401, a neispravan emoji 400', async () => {
    const guest = request(app.getHttpServer());
    await guest.put(url('👍')).expect(401);
    await guest.delete(url('👍')).expect(401);
    for (const value of ['a', '1', '👍👍', 'a.b', '$inc']) {
      await add(reader, value).expect(400);
      await remove(reader, value).expect(400);
    }
  });

  it('na blog koji nije objavljen ne može da se reaguje', async () => {
    await add(reader, '👍').expect(200);
    await author.post(`/api/my/posts/${post.id}/unpublish`).expect(200);
    await add(author, '🔥').expect(404);
    await remove(reader, '👍').expect(404);

    await db
      .collection('posts')
      .updateOne(
        { _id: new ObjectId(post.id) },
        { $set: { status: 'removed', removedReason: 'razlog' } },
      );
    await add(reader, '🔥').expect(404);
    await reader.put(url('👍', 'ne-postoji')).expect(404);
    expect((await stored())?.reactions).toEqual({ '👍': 1 });
  });
});
