import { LIMITS } from '@blog/shared';

export interface Env {
  NODE_ENV: 'production' | 'development' | 'test';
  PORT: number;
  MONGO_URI: string;
  MONGO_DB: string;
  COOKIE_SECURE: boolean;
  SESSION_TTL_DAYS: number;
  ADMIN_USERNAME: string;
  ADMIN_PASSWORD: string;
  REGISTER_RATE_LIMIT: number;
  ALLOWED_ORIGINS: string[];
  TRUST_PROXY: number;
}

type Raw = Record<string, unknown>;

function text(raw: Raw, key: string, fallback?: string): string {
  const value = raw[key];
  if (value === undefined || value === '') {
    if (fallback === undefined) throw new Error(`Nedostaje promenljiva ${key}`);
    return fallback;
  }
  return String(value);
}

function integer(raw: Raw, key: string, fallback: number, min: number, max: number): number {
  const value = Number(text(raw, key, String(fallback)));
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new Error(`${key} mora biti ceo broj od ${min} do ${max}`);
  }
  return value;
}

function flag(raw: Raw, key: string, fallback: boolean): boolean {
  const value = text(raw, key, String(fallback));
  if (value !== 'true' && value !== 'false') throw new Error(`${key} mora biti true ili false`);
  return value === 'true';
}

export function validateEnv(raw: Raw): Env {
  const nodeEnv = text(raw, 'NODE_ENV', 'production');
  if (nodeEnv !== 'production' && nodeEnv !== 'development' && nodeEnv !== 'test') {
    throw new Error('NODE_ENV mora biti production, development ili test');
  }

  const adminUsername = text(raw, 'ADMIN_USERNAME', 'admin');
  const { min, max, pattern } = LIMITS.username;
  if (adminUsername.length < min || adminUsername.length > max || !pattern.test(adminUsername)) {
    throw new Error(`ADMIN_USERNAME mora imati ${min}..${max} znakova (a-z, 0-9, _)`);
  }

  const adminPassword = text(raw, 'ADMIN_PASSWORD');
  if (adminPassword.length < LIMITS.password.min || adminPassword.length > LIMITS.password.max) {
    throw new Error(
      `ADMIN_PASSWORD mora imati ${LIMITS.password.min}..${LIMITS.password.max} znakova`,
    );
  }
  if (nodeEnv === 'production' && adminPassword === 'change-me') {
    throw new Error('ADMIN_PASSWORD ne sme biti change-me u produkciji');
  }

  return {
    NODE_ENV: nodeEnv,
    PORT: integer(raw, 'PORT', 3000, 1, 65535),
    MONGO_URI: text(raw, 'MONGO_URI'),
    MONGO_DB: text(raw, 'MONGO_DB', 'blog'),
    COOKIE_SECURE: flag(raw, 'COOKIE_SECURE', false),
    SESSION_TTL_DAYS: integer(raw, 'SESSION_TTL_DAYS', 7, 1, 365),
    ADMIN_USERNAME: adminUsername,
    ADMIN_PASSWORD: adminPassword,
    REGISTER_RATE_LIMIT: integer(raw, 'REGISTER_RATE_LIMIT', 5, 1, 10000),
    ALLOWED_ORIGINS: text(raw, 'ALLOWED_ORIGINS', '')
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
    TRUST_PROXY: integer(raw, 'TRUST_PROXY', 0, 0, 10),
  };
}
