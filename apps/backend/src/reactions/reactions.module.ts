import { Module } from '@nestjs/common';
import { ReactionsRepositoryService } from './reactions-repository.service';

@Module({
  providers: [ReactionsRepositoryService],
  exports: [ReactionsRepositoryService],
})
export class ReactionsModule {}
