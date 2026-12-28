import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Db, MongoClient } from 'mongodb';
import { Env } from '../config/env';

@Injectable()
export class MongoService implements OnModuleDestroy {
  readonly client: MongoClient;
  readonly db: Db;

  constructor(config: ConfigService<Env, true>) {
    this.client = new MongoClient(config.get('MONGO_URI', { infer: true }));
    this.db = this.client.db(config.get('MONGO_DB', { infer: true }));
  }

  async onModuleDestroy(): Promise<void> {
    await this.client.close();
  }
}
