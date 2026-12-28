import { MongoClient } from 'mongodb';
import { applyTestEnv, TEST_DB } from './test-env';

export default async function globalSetup(): Promise<void> {
  applyTestEnv();
  const name = process.env.MONGO_DB;
  if (name !== TEST_DB) {
    throw new Error(`Integracioni testovi brišu samo bazu ${TEST_DB}, a zadata je ${name}`);
  }
  const client = new MongoClient(process.env.MONGO_URI as string);
  try {
    await client.db(name).dropDatabase();
  } finally {
    await client.close();
  }
}
