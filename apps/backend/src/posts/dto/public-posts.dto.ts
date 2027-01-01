import { LIMITS } from '@blog/shared';
import { Transform, Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Matches, Max, Min } from 'class-validator';
import { CURSOR_PATTERN } from '../public-post';

const MAX_PAGE_SIZE = 50;
const PAGE_SIZE_MESSAGE = `Broj blogova po strani mora biti od 1 do ${MAX_PAGE_SIZE}`;

export class ListPublicPostsDto {
  @IsOptional()
  @Matches(CURSOR_PATTERN, { message: 'Neispravan kursor' })
  before?: string;

  @Type(() => Number)
  @IsInt({ message: PAGE_SIZE_MESSAGE })
  @Min(1, { message: PAGE_SIZE_MESSAGE })
  @Max(MAX_PAGE_SIZE, { message: PAGE_SIZE_MESSAGE })
  limit = 10;

  @IsOptional()
  @Matches(LIMITS.tags.pattern, { message: 'Neispravan tag' })
  tag?: string;

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  @IsString({ message: 'Neispravno ime autora' })
  author?: string;
}
