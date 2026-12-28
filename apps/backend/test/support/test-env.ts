export const TEST_DB = 'blog_test';

export function applyTestEnv(): void {
  process.env.NODE_ENV = 'test';
  process.env.MONGO_URI ??= 'mongodb://127.0.0.1:27017/?directConnection=true';
  process.env.MONGO_DB ??= TEST_DB;
  process.env.ADMIN_USERNAME = 'admin';
  process.env.ADMIN_PASSWORD = 'test-admin-lozinka';
  process.env.REGISTER_RATE_LIMIT = '1000';
}
