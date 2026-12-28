import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomBytes } from 'node:crypto';
import { Collection, ObjectId } from 'mongodb';
import { Env } from '../config/env';
import { MongoService } from '../mongo/mongo.service';
import { SessionDoc } from './session';

const DAY_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class SessionsService {
  private readonly sessions: Collection<SessionDoc>;

  constructor(
    mongo: MongoService,
    private readonly config: ConfigService<Env, true>,
  ) {
    this.sessions = mongo.db.collection<SessionDoc>('sessions');
  }

  get maxAgeMs(): number {
    return this.config.get('SESSION_TTL_DAYS', { infer: true }) * DAY_MS;
  }

  async create(userId: ObjectId): Promise<SessionDoc> {
    const now = new Date();
    const session: SessionDoc = {
      _id: randomBytes(32).toString('base64url'),
      userId,
      createdAt: now,
      expiresAt: new Date(now.getTime() + this.maxAgeMs),
    };
    await this.sessions.insertOne(session);
    return session;
  }

  // ttl monitor briše sa zakašnjenjem do minut, pa se istek proverava i ovde
  findActive(id: string): Promise<SessionDoc | null> {
    return this.sessions.findOne({ _id: id, expiresAt: { $gt: new Date() } });
  }

  async delete(id: string): Promise<void> {
    await this.sessions.deleteOne({ _id: id });
  }

  async deleteForUser(userId: ObjectId): Promise<void> {
    await this.sessions.deleteMany({ userId });
  }
}
