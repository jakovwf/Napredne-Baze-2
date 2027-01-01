import { Block, BlockType } from '@blog/shared';

export const BLOCK_LABELS: Record<BlockType, string> = {
  h1: 'Naslov 1',
  h2: 'Naslov 2',
  h3: 'Naslov 3',
  p: 'Paragraf',
  ul: 'Lista',
  ol: 'Numerisana lista',
  quote: 'Citat',
  code: 'Kod',
  table: 'Tabela',
  image: 'Slika',
  callout: 'Napomena',
  divider: 'Razdelnik',
};

// crypto.randomUUID ne postoji kad se aplikacija otvori preko http-a van localhost-a
function newId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export function newBlock(type: BlockType): Block {
  const id = newId();
  switch (type) {
    case 'h1':
    case 'h2':
    case 'h3':
      return { id, type, text: '' };
    case 'p':
    case 'quote':
      return { id, type, text: '' };
    case 'ul':
    case 'ol':
      return { id, type, items: [''] };
    case 'code':
      return { id, type, lang: '', code: '' };
    case 'table':
      return { id, type, header: ['', ''], rows: [['', '']] };
    case 'image':
      return { id, type, fileId: null, alt: '' };
    case 'callout':
      return { id, type, variant: 'info', text: '' };
    case 'divider':
      return { id, type };
  }
}
