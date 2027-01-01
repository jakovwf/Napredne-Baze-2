import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import type { AuthUser } from '@blog/shared';
import { CurrentUser } from '../auth/current-user.decorator';
import { OptionalSessionGuard } from '../auth/optional-session.guard';
import { ListPublicPostsDto } from './dto/public-posts.dto';
import { PublicPostsService } from './public-posts.service';

@Controller('posts')
export class PublicPostsController {
  constructor(private readonly posts: PublicPostsService) {}

  @Get()
  list(@Query() query: ListPublicPostsDto) {
    return this.posts.list(query);
  }

  @Get(':slug/related')
  related(@Param('slug') slug: string) {
    return this.posts.listRelated(slug);
  }

  @Get(':slug')
  @UseGuards(OptionalSessionGuard)
  get(@Param('slug') slug: string, @CurrentUser() user?: AuthUser) {
    return this.posts.get(slug, user);
  }
}
