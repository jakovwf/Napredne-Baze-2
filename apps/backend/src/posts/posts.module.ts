import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { MyPostsController } from './my-posts.controller';
import { PostsRepositoryService } from './posts-repository.service';
import { PostsService } from './posts.service';

@Module({
  imports: [AuthModule],
  controllers: [MyPostsController],
  providers: [PostsService, PostsRepositoryService],
})
export class PostsModule {}
