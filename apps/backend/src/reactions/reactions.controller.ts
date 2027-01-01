import { Controller, Delete, Param, Put, UseGuards } from '@nestjs/common';
import type { AuthUser } from '@blog/shared';
import { CurrentUser } from '../auth/current-user.decorator';
import { SessionGuard } from '../auth/session.guard';
import { ParseEmojiPipe } from './parse-emoji.pipe';
import { ReactionsService } from './reactions.service';

@Controller('posts/:slug/reactions/:emoji')
@UseGuards(SessionGuard)
export class ReactionsController {
  constructor(private readonly reactions: ReactionsService) {}

  @Put()
  add(
    @CurrentUser() user: AuthUser,
    @Param('slug') slug: string,
    @Param('emoji', ParseEmojiPipe) emoji: string,
  ) {
    return this.reactions.add(user, slug, emoji);
  }

  @Delete()
  remove(
    @CurrentUser() user: AuthUser,
    @Param('slug') slug: string,
    @Param('emoji', ParseEmojiPipe) emoji: string,
  ) {
    return this.reactions.remove(user, slug, emoji);
  }
}
