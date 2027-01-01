import { LIMITS } from '@blog/shared';
import { NestExpressApplication } from '@nestjs/platform-express';
import { Db, ObjectId } from 'mongodb';
import request from 'supertest';
import { MongoService } from '../src/mongo/mongo.service';
import { createApp } from './support/create-app';
import { imageOf, PNG_HEADER } from './support/images';

const webp = Buffer.from('RIFF\x10\x00\x00\x00WEBPVP8 ', 'latin1');
const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00]);

describe('slike', () => {
  let app: NestExpressApplication;
  let db: Db;
  let user: ReturnType<typeof request.agent>;

  const upload = (content: Buffer, filename = 'slika.png', contentType = 'image/png') =>
    user.post('/api/my/media').attach('file', content, { filename, contentType });
  const countFiles = () => db.collection('media.files').countDocuments();

  beforeAll(async () => {
    app = await createApp();
    db = app.get(MongoService).db;
    user = request.agent(app.getHttpServer());
    await user
      .post('/api/auth/register')
      .send({ username: 'autor_slika', password: 'lozinka-za-test' })
      .expect(201);
  });

  afterAll(async () => {
    await app.close();
  });

  it.each([
    ['image/png', PNG_HEADER],
    ['image/jpeg', jpeg],
    ['image/webp', webp],
  ])('prepoznaje %s po sadržaju i vraća istu sliku svima', async (type, content) => {
    const { body } = await upload(content, 'šljiva.txt', 'text/plain').expect(201);

    const response = await request(app.getHttpServer()).get(`/api/media/${body.id}`).expect(200);
    expect(response.body).toEqual(content);
    expect(response.headers).toMatchObject({
      'content-type': type,
      'content-length': String(content.length),
      'cache-control': expect.stringContaining('max-age='),
      'x-content-type-options': 'nosniff',
    });

    const file = await db.collection('media.files').findOne({ _id: new ObjectId(body.id) });
    expect(file?.metadata).toEqual({
      originalName: 'šljiva.txt',
      contentType: type,
      uploadedBy: expect.any(ObjectId),
    });
  });

  it('If-None-Match sa istim ETag-om daje 304 bez tela', async () => {
    const { body } = await upload(PNG_HEADER).expect(201);
    const url = `/api/media/${body.id}`;
    const { etag } = (await user.get(url).expect(200)).headers;
    expect(etag).toBeTruthy();

    const cached = await user.get(url).set('If-None-Match', etag).expect(304);
    expect(cached.headers.etag).toBe(etag);
    expect(cached.text).toBe('');
    await user.get(url).set('If-None-Match', '"druga"').expect(200);
  });

  it('odbija pogrešan sadržaj i kad ima ekstenziju png', async () => {
    const before = await countFiles();
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>');
    for (const content of [svg, Buffer.from('običan tekst'), Buffer.alloc(0)]) {
      await upload(content).expect(415);
    }
    expect(await countFiles()).toBe(before);
  });

  it('prima sliku od tačno 5 MB, a veću odbija', async () => {
    await upload(imageOf(LIMITS.image.maxBytes)).expect(201);
    const before = await countFiles();
    const { body } = await upload(imageOf(LIMITS.image.maxBytes + 1)).expect(413);
    expect(body.message).toBe('Slika sme da ima najviše 5 MB');
    expect(await countFiles()).toBe(before);
  });

  it('otpremanje traži prijavu i jednu sliku u polju file', async () => {
    await request(app.getHttpServer()).post('/api/my/media').expect(401);
    await user.post('/api/my/media').expect(400);
    await user.post('/api/my/media').attach('slika', PNG_HEADER, 'slika.png').expect(400);
  });

  it('nepostojeća slika je 404', async () => {
    await user.get(`/api/media/${new ObjectId().toHexString()}`).expect(404);
  });
});
