import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { ReactionsController } from './reactions.controller';
import { ReactionsRepositoryService } from './reactions-repository.service';
import { ReactionsService } from './reactions.service';

@Module({
  imports: [AuthModule],
  controllers: [ReactionsController],
  providers: [ReactionsRepositoryService, ReactionsService],
  exports: [ReactionsRepositoryService],
})
export class ReactionsModule {}
