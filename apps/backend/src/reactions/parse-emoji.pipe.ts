import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';
import { normalizeEmoji } from '@blog/shared';

@Injectable()
export class ParseEmojiPipe implements PipeTransform<string, string> {
  transform(value: string): string {
    const emoji = normalizeEmoji(value);
    if (emoji === null) throw new BadRequestException('Reakcija mora biti tačno jedan emoji');
    return emoji;
  }
}
