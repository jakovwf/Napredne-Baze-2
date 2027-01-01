import {
  BadRequestException,
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
  PayloadTooLargeException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { LIMITS } from '@blog/shared';

const MAX_MEGABYTES = LIMITS.image.maxBytes / 1024 / 1024;

@Injectable()
export class ImageUploadInterceptor implements NestInterceptor {
  private readonly upload = new (FileInterceptor('file', {
    limits: { fileSize: LIMITS.image.maxBytes, files: 1, fields: 0 },
    defParamCharset: 'utf8',
  }))();

  async intercept(context: ExecutionContext, next: CallHandler) {
    try {
      return await this.upload.intercept(context, next);
    } catch (error) {
      if (error instanceof PayloadTooLargeException) {
        throw new PayloadTooLargeException(`Slika sme da ima najviše ${MAX_MEGABYTES} MB`);
      }
      if (error instanceof BadRequestException) {
        throw new BadRequestException('Pošaljite jednu sliku u polju file');
      }
      throw error;
    }
  }
}
