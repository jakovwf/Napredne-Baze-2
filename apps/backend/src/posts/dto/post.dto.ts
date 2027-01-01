import { Block, LIMITS, POST_STATUSES, type PostStatus } from '@blog/shared';
import { applyDecorators } from '@nestjs/common';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsIn,
  IsInt,
  IsMongoId,
  IsOptional,
  Matches,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { IsText, IsTextList } from '../../common/text.validator';
import { toBlockDto } from './block.dto';

const IsVersion = () =>
  applyDecorators(
    IsInt({ message: 'Verzija mora biti ceo broj' }),
    Min(1, { message: 'Verzija mora biti pozitivan broj' }),
  );

export abstract class PostContentDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsText(LIMITS.title.max, 1)
  title!: string;

  @IsText(LIMITS.excerpt.max)
  excerpt!: string;

  @IsTextList(LIMITS.tags.maxCount, LIMITS.tags.maxLength)
  @Matches(LIMITS.tags.pattern, {
    each: true,
    message: 'Tag sme da sadrži samo mala slova, cifre i crtice',
  })
  @ArrayUnique({ message: 'Tagovi ne smeju da se ponavljaju' })
  tags!: string[];

  @ValidateIf((_, value) => value !== null)
  @IsMongoId({ message: 'Naslovna slika mora biti id slike ili null' })
  coverImageId!: string | null;

  @Transform(({ value }) => (Array.isArray(value) ? value.map(toBlockDto) : value))
  @IsArray({ message: 'Blokovi moraju biti niz' })
  @ArrayMaxSize(LIMITS.blocks.maxCount, {
    message: `Blog može imati najviše ${LIMITS.blocks.maxCount} blokova`,
  })
  @ValidateNested({ each: true, message: 'Blok nije ispravan' })
  blocks!: Block[];
}

export class CreatePostDto extends PostContentDto {
  override excerpt = '';
  override tags: string[] = [];
  override coverImageId: string | null = null;
  override blocks: Block[] = [];
}

export class UpdatePostDto extends PostContentDto {
  @IsVersion()
  version!: number;
}

export class PublishPostDto {
  @IsVersion()
  version!: number;
}

export class ListMyPostsDto {
  @IsOptional()
  @IsIn(POST_STATUSES, { message: 'Nepoznat status' })
  status?: PostStatus;
}
