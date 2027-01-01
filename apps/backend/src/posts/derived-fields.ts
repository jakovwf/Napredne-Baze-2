import { Block, BlockType, WORDS_PER_MINUTE } from '@blog/shared';

export interface PostStats {
  blockCount: number;
  wordCount: number;
  readingMinutes: number;
  blockTypes: Partial<Record<BlockType, number>>;
}

export interface DerivedFields {
  plainText: string;
  stats: PostStats;
}

function blockTexts(block: Block): string[] {
  switch (block.type) {
    case 'h1':
    case 'h2':
    case 'h3':
    case 'p':
    case 'callout':
      return [block.text];
    case 'quote':
      return [block.text, block.cite ?? ''];
    case 'ul':
    case 'ol':
      return block.items;
    case 'table':
      return [...block.header, ...block.rows.flat()];
    case 'code':
    case 'image':
    case 'divider':
      return [];
  }
}

export function deriveFields(blocks: readonly Block[]): DerivedFields {
  const plainText = blocks
    .flatMap(blockTexts)
    .map((text) => text.trim())
    .filter(Boolean)
    .join('\n');
  const wordCount = plainText.split(/\s+/).filter(Boolean).length;

  const blockTypes: PostStats['blockTypes'] = {};
  for (const { type } of blocks) {
    blockTypes[type] = (blockTypes[type] ?? 0) + 1;
  }

  return {
    plainText,
    stats: {
      blockCount: blocks.length,
      wordCount,
      readingMinutes: Math.max(1, Math.ceil(wordCount / WORDS_PER_MINUTE)),
      blockTypes,
    },
  };
}
