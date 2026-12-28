import { Controller, Get, UseGuards } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { RoleGuard } from '../src/auth/role.guard';
import { SessionGuard } from '../src/auth/session.guard';
import { MongoService } from '../src/mongo/mongo.service';
import { createApp } from './support/create-app';

@Controller('test-admin')
@UseGuards(SessionGuard, RoleGuard('admin'))
class TestAdminController {
  @Get()
  ok() {
    return { ok: true };
  }
}

describe('auth', () => {
  let app: NestExpressApplication;
  const password = 'lozinka-za-test';

  const server = () => app.getHttpServer();
  const register = (username: string) =>
    request.agent(server()).post('/api/auth/register').send({ username, password });

  beforeAll(async () => {
    app = await createApp([TestAdminController]);
  });

  afterAll(async () => {
    await app.close();
  });

  it('registracija, prijava, me i odjava', async () => {
    const agent = request.agent(server());

    const registered = await agent
      .post('/api/auth/register')
      .send({ username: 'Marija', password });
    expect(registered.status).toBe(201);
    expect(registered.body).toMatchObject({ username: 'marija', role: 'user' });
    expect(registered.headers['set-cookie'][0]).toMatch(/sid=.+HttpOnly.+SameSite=Lax/i);

    await agent.post('/api/auth/logout').expect(204);
    await agent.get('/api/auth/me').expect(401);

    await agent.post('/api/auth/login').send({ username: 'marija', password }).expect(200);
    const me = await agent.get('/api/auth/me').expect(200);
    expect(me.body).toMatchObject({ username: 'marija', role: 'user' });
    expect(me.body.passwordHash).toBeUndefined();

    await agent
      .post('/api/auth/login')
      .send({ username: 'marija', password: 'pogresna' })
      .expect(401);
  });

  it('zauzeto korisničko ime daje 409, i pri istovremenoj registraciji', async () => {
    await register('zauzeto').expect(201);
    await register('zauzeto').expect(409);

    const results = await Promise.all([register('trka'), register('trka')]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
  });

  it('bez sesije je 401', async () => {
    await request(server()).get('/api/auth/me').expect(401);
    await request(server()).get('/api/test-admin').expect(401);
  });

  it('običan korisnik na admin ruti dobija 403, a admin 200', async () => {
    const user = request.agent(server());
    await user.post('/api/auth/register').send({ username: 'obican', password }).expect(201);
    await user.get('/api/test-admin').expect(403);

    const admin = request.agent(server());
    await admin
      .post('/api/auth/login')
      .send({ username: 'admin', password: 'test-admin-lozinka' })
      .expect(200);
    await admin.get('/api/test-admin').expect(200);
  });

  it('blokiran korisnik je odbijen i sa sesijom i pri prijavi', async () => {
    const agent = request.agent(server());
    await agent.post('/api/auth/register').send({ username: 'blokiran', password }).expect(201);
    await agent.get('/api/auth/me').expect(200);

    await app
      .get(MongoService)
      .db.collection('users')
      .updateOne({ username: 'blokiran' }, { $set: { disabled: true } });

    await agent.get('/api/auth/me').expect(403);
    await request(server())
      .post('/api/auth/login')
      .send({ username: 'blokiran', password })
      .expect(403);
  });
});
