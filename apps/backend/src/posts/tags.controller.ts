import { Controller, Get } from '@nestjs/common';
import { PublicPostsService } from './public-posts.service';

@Controller('tags')
export class TagsController {
  constructor(private readonly posts: PublicPostsService) {}

  @Get()
  list() {
    return this.posts.listTags();
  }
}
