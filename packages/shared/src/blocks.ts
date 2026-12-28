export const HEADING_TYPES = ['h1', 'h2', 'h3'] as const;
export const LIST_TYPES = ['ul', 'ol'] as const;
export const CALLOUT_VARIANTS = ['info', 'warning', 'tip'] as const;

export const BLOCK_TYPES = [
  ...HEADING_TYPES,
  'p',
  ...LIST_TYPES,
  'quote',
  'code',
  'table',
  'image',
  'callout',
  'divider',
] as const;

export type BlockType = (typeof BLOCK_TYPES)[number];
export type CalloutVariant = (typeof CALLOUT_VARIANTS)[number];

export interface HeadingBlock {
  id: string;
  type: 'h1' | 'h2' | 'h3';
  text: string;
}

export interface ParagraphBlock {
  id: string;
  type: 'p';
  text: string;
}

export interface ListBlock {
  id: string;
  type: 'ul' | 'ol';
  items: string[];
}

export interface QuoteBlock {
  id: string;
  type: 'quote';
  text: string;
  cite?: string;
}

export interface CodeBlock {
  id: string;
  type: 'code';
  lang: string;
  code: string;
}

export interface TableBlock {
  id: string;
  type: 'table';
  header: string[];
  rows: string[][];
}

export interface ImageBlock {
  id: string;
  type: 'image';
  fileId: string | null;
  alt: string;
  caption?: string;
}

export interface CalloutBlock {
  id: string;
  type: 'callout';
  variant: CalloutVariant;
  text: string;
}

export interface DividerBlock {
  id: string;
  type: 'divider';
}

export type Block =
  | HeadingBlock
  | ParagraphBlock
  | ListBlock
  | QuoteBlock
  | CodeBlock
  | TableBlock
  | ImageBlock
  | CalloutBlock
  | DividerBlock;
