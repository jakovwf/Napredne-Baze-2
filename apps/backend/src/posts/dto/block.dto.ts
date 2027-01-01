import {
  BLOCK_TYPES,
  Block,
  BlockType,
  CALLOUT_VARIANTS,
  CalloutBlock,
  type CalloutVariant,
  CodeBlock,
  DividerBlock,
  HeadingBlock,
  ImageBlock,
  LIMITS,
  ListBlock,
  ParagraphBlock,
  QuoteBlock,
  TableBlock,
} from '@blog/shared';
import { ClassConstructor, plainToInstance } from 'class-transformer';
import { Allow, IsIn, IsMongoId, ValidateIf } from 'class-validator';
import { IsText, IsTextList, IsTextTable } from '../../common/text.validator';

const IfPresent = () => ValidateIf((_, value) => value !== undefined);

abstract class BaseBlockDto {
  @IsText(LIMITS.blocks.idMaxLength, 1)
  id!: string;
}

class HeadingBlockDto extends BaseBlockDto implements HeadingBlock {
  @Allow()
  type!: HeadingBlock['type'];

  @IsText(LIMITS.heading.max)
  text!: string;
}

class ParagraphBlockDto extends BaseBlockDto implements ParagraphBlock {
  @Allow()
  type!: 'p';

  @IsText(LIMITS.paragraph.max)
  text!: string;
}

class ListBlockDto extends BaseBlockDto implements ListBlock {
  @Allow()
  type!: ListBlock['type'];

  @IsTextList(LIMITS.list.maxItems, LIMITS.list.maxItemLength)
  items!: string[];
}

class QuoteBlockDto extends BaseBlockDto implements QuoteBlock {
  @Allow()
  type!: 'quote';

  @IsText(LIMITS.quote.max)
  text!: string;

  @IfPresent()
  @IsText(LIMITS.quote.citeMax)
  cite?: string;
}

class CodeBlockDto extends BaseBlockDto implements CodeBlock {
  @Allow()
  type!: 'code';

  @IsText(LIMITS.code.langMax)
  lang!: string;

  @IsText(LIMITS.code.max)
  code!: string;
}

class TableBlockDto extends BaseBlockDto implements TableBlock {
  @Allow()
  type!: 'table';

  @IsTextList(LIMITS.table.maxColumns, LIMITS.table.maxCellLength, LIMITS.table.minColumns)
  header!: string[];

  @IsTextTable(LIMITS.table.maxRows, LIMITS.table.maxColumns, LIMITS.table.maxCellLength)
  rows!: string[][];
}

class ImageBlockDto extends BaseBlockDto implements ImageBlock {
  @Allow()
  type!: 'image';

  @ValidateIf((_, value) => value !== null)
  @IsMongoId({ message: 'Polje $property mora biti id slike ili null' })
  fileId!: string | null;

  @IsText(LIMITS.image.altMax)
  alt!: string;

  @IfPresent()
  @IsText(LIMITS.image.captionMax)
  caption?: string;
}

class CalloutBlockDto extends BaseBlockDto implements CalloutBlock {
  @Allow()
  type!: 'callout';

  @IsIn(CALLOUT_VARIANTS, { message: 'Nepoznata vrsta napomene' })
  variant!: CalloutVariant;

  @IsText(LIMITS.callout.max)
  text!: string;
}

class DividerBlockDto extends BaseBlockDto implements DividerBlock {
  @Allow()
  type!: 'divider';
}

class UnknownBlockDto {
  @IsIn(BLOCK_TYPES, { message: 'Nepoznat tip bloka' })
  type?: unknown;
}

const BLOCK_DTOS: Record<BlockType, ClassConstructor<Block>> = {
  h1: HeadingBlockDto,
  h2: HeadingBlockDto,
  h3: HeadingBlockDto,
  p: ParagraphBlockDto,
  ul: ListBlockDto,
  ol: ListBlockDto,
  quote: QuoteBlockDto,
  code: CodeBlockDto,
  table: TableBlockDto,
  image: ImageBlockDto,
  callout: CalloutBlockDto,
  divider: DividerBlockDto,
};

const isBlockType = (type: unknown): type is BlockType =>
  (BLOCK_TYPES as readonly unknown[]).includes(type);

export function toBlockDto(value: unknown): Block | UnknownBlockDto {
  const type = (value as { type?: unknown } | null)?.type;
  return isBlockType(type) ? plainToInstance(BLOCK_DTOS[type], value) : new UnknownBlockDto();
}
