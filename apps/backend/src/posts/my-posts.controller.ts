import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import type { AuthUser } from '@blog/shared';
import { ObjectId } from 'mongodb';
import { CurrentUser } from '../auth/current-user.decorator';
import { SessionGuard } from '../auth/session.guard';
import { ParseObjectIdPipe } from '../common/parse-object-id.pipe';
import { CreatePostDto, ListMyPostsDto, PublishPostDto, UpdatePostDto } from './dto/post.dto';
import { PostsService } from './posts.service';

@Controller('my/posts')
@UseGuards(SessionGuard)
export class MyPostsController {
  constructor(private readonly posts: PostsService) {}

  @Get()
  list(@CurrentUser() user: AuthUser, @Query() query: ListMyPostsDto) {
    return this.posts.listMine(user, query.status);
  }

  @Get(':id')
  get(@CurrentUser() user: AuthUser, @Param('id', ParseObjectIdPipe) id: ObjectId) {
    return this.posts.getMine(user, id);
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreatePostDto) {
    return this.posts.create(user, dto);
  }

  @Put(':id')
  update(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseObjectIdPipe) id: ObjectId,
    @Body() dto: UpdatePostDto,
  ) {
    return this.posts.update(user, id, dto);
  }

  @Post(':id/publish')
  @HttpCode(200)
  publish(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseObjectIdPipe) id: ObjectId,
    @Body() dto: PublishPostDto,
  ) {
    return this.posts.publish(user, id, dto.version);
  }

  @Post(':id/unpublish')
  @HttpCode(200)
  unpublish(@CurrentUser() user: AuthUser, @Param('id', ParseObjectIdPipe) id: ObjectId) {
    return this.posts.unpublish(user, id);
  }

  @Delete(':id')
  @HttpCode(204)
  delete(@CurrentUser() user: AuthUser, @Param('id', ParseObjectIdPipe) id: ObjectId) {
    return this.posts.delete(user, id);
  }
}
