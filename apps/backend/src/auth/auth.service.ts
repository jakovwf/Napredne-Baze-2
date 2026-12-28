import {
  ConflictException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthUser } from '@blog/shared';
import { ObjectId } from 'mongodb';
import { Env } from '../config/env';
import { hashPassword, verifyPassword } from '../users/password';
import { UserDoc } from '../users/user';
import { UsersService } from '../users/users.service';
import { RateLimiter } from './rate-limiter';
import { SessionDoc } from './session';
import { SessionsService } from './sessions.service';

const HOUR_MS = 60 * 60 * 1000;
const LOGIN_MAX_FAILURES = 10;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;

export function toAuthUser(user: UserDoc): AuthUser {
  return { id: user._id.toHexString(), username: user.username, role: user.role };
}

function tooManyRequests(message: string): HttpException {
  return new HttpException(message, HttpStatus.TOO_MANY_REQUESTS);
}

@Injectable()
export class AuthService {
  private readonly registerLimiter: RateLimiter;
  private readonly loginLimiter = new RateLimiter(LOGIN_MAX_FAILURES, LOGIN_WINDOW_MS);
  private dummyHash?: Promise<string>;

  constructor(
    private readonly users: UsersService,
    private readonly sessions: SessionsService,
    config: ConfigService<Env, true>,
  ) {
    this.registerLimiter = new RateLimiter(
      config.get('REGISTER_RATE_LIMIT', { infer: true }),
      HOUR_MS,
    );
  }

  async register(username: string, password: string, ip: string) {
    if (this.registerLimiter.isLimited(ip)) {
      throw tooManyRequests('Previše pokušaja registracije, pokušajte kasnije');
    }
    this.registerLimiter.hit(ip);

    const passwordHash = await hashPassword(password);
    let user: UserDoc;
    try {
      user = await this.users.create(username, passwordHash);
    } catch (error) {
      if ((error as { code?: number }).code === 11000) {
        throw new ConflictException('Korisničko ime je zauzeto');
      }
      throw error;
    }
    return { user: toAuthUser(user), session: await this.sessions.create(user._id) };
  }

  async login(username: string, password: string, ip: string) {
    if (this.loginLimiter.isLimited(ip)) {
      throw tooManyRequests('Previše neuspešnih pokušaja prijave, pokušajte kasnije');
    }

    const user = await this.users.findByUsername(username);
    const hash = user?.passwordHash ?? (await this.getDummyHash());
    const valid = await verifyPassword(hash, password);
    if (!user || !valid) {
      this.loginLimiter.hit(ip);
      throw new UnauthorizedException('Pogrešno korisničko ime ili lozinka');
    }
    if (user.disabled) throw new ForbiddenException('Nalog je blokiran');

    this.loginLimiter.reset(ip);
    return { user: toAuthUser(user), session: await this.sessions.create(user._id) };
  }

  logout(sessionId: string | undefined): Promise<void> {
    return sessionId ? this.sessions.delete(sessionId) : Promise.resolve();
  }

  async findUserBySession(sessionId: string): Promise<UserDoc | null> {
    const session: SessionDoc | null = await this.sessions.findActive(sessionId);
    return session ? this.users.findById(session.userId as ObjectId) : null;
  }

  private getDummyHash(): Promise<string> {
    this.dummyHash ??= hashPassword('nepostojeca-lozinka');
    return this.dummyHash;
  }
}
