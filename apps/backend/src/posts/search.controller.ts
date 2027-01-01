import { Controller, Get, Query } from '@nestjs/common';
import { SearchPostsDto } from './dto/public-posts.dto';
import { PublicPostsService } from './public-posts.service';

@Controller('search')
export class SearchController {
  constructor(private readonly posts: PublicPostsService) {}

  @Get()
  search(@Query() query: SearchPostsDto) {
    return this.posts.search(query);
  }
}
