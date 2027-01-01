import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { MediaModule } from '../media/media.module';
import { ReactionsModule } from '../reactions/reactions.module';
import { UsersModule } from '../users/users.module';
import { MyPostsController } from './my-posts.controller';
import { PostsRepositoryService } from './posts-repository.service';
import { PostsService } from './posts.service';
import { PublicPostsController } from './public-posts.controller';
import { TagsController } from './tags.controller';
import { PublicPostsService } from './public-posts.service';
import { SearchController } from './search.controller';

@Module({
  imports: [AuthModule, MediaModule, ReactionsModule, UsersModule],
  controllers: [MyPostsController, PublicPostsController, TagsController, SearchController],
  providers: [PostsService, PostsRepositoryService, PublicPostsService],
})
export class PostsModule {}
