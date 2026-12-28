import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Collection, ObjectId } from 'mongodb';
import { Env } from '../config/env';
import { MongoSetupService } from '../mongo/mongo-setup.service';
import { MongoService } from '../mongo/mongo.service';
import { hashPassword } from './password';
import { UserDoc } from './user';

@Injectable()
export class UsersService implements OnModuleInit {
  private readonly users: Collection<UserDoc>;

  constructor(
    mongo: MongoService,
    private readonly setup: MongoSetupService,
    private readonly config: ConfigService<Env, true>,
  ) {
    this.users = mongo.db.collection<UserDoc>('users');
  }

  async onModuleInit(): Promise<void> {
    await this.setup.ensureReady();
    await this.seedAdmin();
  }

  findByUsername(username: string): Promise<UserDoc | null> {
    return this.users.findOne({ username });
  }

  findById(id: ObjectId): Promise<UserDoc | null> {
    return this.users.findOne({ _id: id });
  }

  async create(username: string, passwordHash: string): Promise<UserDoc> {
    const user: UserDoc = {
      _id: new ObjectId(),
      username,
      passwordHash,
      role: 'user',
      disabled: false,
      createdAt: new Date(),
    };
    await this.users.insertOne(user);
    return user;
  }

  private async seedAdmin(): Promise<void> {
    const username = this.config.get('ADMIN_USERNAME', { infer: true });
    if (await this.findByUsername(username)) return;
    const passwordHash = await hashPassword(this.config.get('ADMIN_PASSWORD', { infer: true }));
    await this.users.updateOne(
      { username },
      {
        $setOnInsert: { passwordHash, role: 'admin', disabled: false, createdAt: new Date() },
      },
      { upsert: true },
    );
  }
}
