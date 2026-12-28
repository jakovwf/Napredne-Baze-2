import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { MongoService } from '../mongo/mongo.service';

@Controller('health')
export class HealthController {
  constructor(private readonly mongo: MongoService) {}

  @Get()
  async check() {
    try {
      await this.mongo.db.command({ ping: 1 });
      const hello = await this.mongo.db.command({ hello: 1 });
      if (!hello.isWritablePrimary) throw new Error('čvor nije PRIMARY');
      return { status: 'ok', mongo: 'primary' };
    } catch {
      throw new ServiceUnavailableException('Baza nije dostupna ili čvor nije PRIMARY');
    }
  }
}
