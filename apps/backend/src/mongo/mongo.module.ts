import { Global, Module } from '@nestjs/common';
import { MongoService } from './mongo.service';
import { MongoSetupService } from './mongo-setup.service';

@Global()
@Module({
  providers: [MongoService, MongoSetupService],
  exports: [MongoService],
})
export class MongoModule {}
