import { LIMITS } from '@blog/shared';
import { applyDecorators } from '@nestjs/common';
import { Transform, Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Matches, Max, Min } from 'class-validator';
import { IsText } from '../../common/text.validator';
import { CURSOR_PATTERN } from '../public-post';

const MAX_PAGE_SIZE = 50;
const MAX_PAGE = 1000;
const PAGE_MESSAGE = `Strana mora biti broj od 1 do ${MAX_PAGE}`;
const PAGE_SIZE_MESSAGE = `Broj blogova po strani mora biti od 1 do ${MAX_PAGE_SIZE}`;

const IsNumberInRange = (max: number, message: string) =>
  applyDecorators(
    Type(() => Number),
    IsInt({ message }),
    Min(1, { message }),
    Max(max, { message }),
  );

export class ListPublicPostsDto {
  @IsOptional()
  @Matches(CURSOR_PATTERN, { message: 'Neispravan kursor' })
  before?: string;

  @IsNumberInRange(MAX_PAGE_SIZE, PAGE_SIZE_MESSAGE)
  limit = 10;

  @IsOptional()
  @Matches(LIMITS.tags.pattern, { message: 'Neispravan tag' })
  tag?: string;

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  @IsString({ message: 'Neispravno ime autora' })
  author?: string;
}

export class SearchPostsDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsText(LIMITS.search.max, 1, `Upit za pretragu mora imati od 1 do ${LIMITS.search.max} znakova`)
  q!: string;

  @IsNumberInRange(MAX_PAGE, PAGE_MESSAGE)
  page = 1;

  @IsNumberInRange(MAX_PAGE_SIZE, PAGE_SIZE_MESSAGE)
  limit = 10;
}
