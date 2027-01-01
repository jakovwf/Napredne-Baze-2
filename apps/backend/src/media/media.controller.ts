import {
  Controller,
  Get,
  HttpStatus,
  Param,
  Post,
  Req,
  Res,
  StreamableFile,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import type { AuthUser } from '@blog/shared';
import type { Request, Response } from 'express';
import { ObjectId } from 'mongodb';
import { CurrentUser } from '../auth/current-user.decorator';
import { SessionGuard } from '../auth/session.guard';
import { ParseObjectIdPipe } from '../common/parse-object-id.pipe';
import { ImageUploadInterceptor } from './image-upload.interceptor';
import { MediaService } from './media.service';
import type { UploadedImage } from './media.service';

@Controller()
export class MediaController {
  constructor(private readonly media: MediaService) {}

  @Post('my/media')
  @UseGuards(SessionGuard)
  @UseInterceptors(ImageUploadInterceptor)
  async upload(@CurrentUser() user: AuthUser, @UploadedFile() image?: UploadedImage) {
    return { id: await this.media.saveImage(image, new ObjectId(user.id)) };
  }

  @Get('media/:id')
  async get(
    @Param('id', ParseObjectIdPipe) id: ObjectId,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StreamableFile | undefined> {
    const file = await this.media.getFile(id);
    res.set({
      ETag: `"${id.toHexString()}"`,
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
    });
    if (req.fresh) {
      res.status(HttpStatus.NOT_MODIFIED);
      return undefined;
    }
    return new StreamableFile(this.media.openFile(id), {
      type: file.metadata.contentType,
      length: file.length,
    });
  }
}
