import { Block } from './blocks';

export type PublishError =
  | { blockId: string; message: string }
  | { field: 'title' | 'blocks' | 'coverImageId'; message: string };

const isBlank = (text: string): boolean => text.trim() === '';

function blockError(block: Block): string | null {
  switch (block.type) {
    case 'h1':
    case 'h2':
    case 'h3':
      return isBlank(block.text) ? 'Unesite tekst naslova' : null;
    case 'p':
      return isBlank(block.text) ? 'Unesite tekst paragrafa' : null;
    case 'ul':
    case 'ol':
      if (block.items.length === 0) return 'Lista mora imati bar jednu stavku';
      return block.items.some(isBlank) ? 'Popunite ili uklonite prazne stavke liste' : null;
    case 'quote':
      return isBlank(block.text) ? 'Unesite tekst citata' : null;
    case 'code':
      return isBlank(block.code) ? 'Unesite kod' : null;
    case 'image':
      return block.fileId === null || isBlank(block.fileId) ? 'Izaberite sliku' : null;
    case 'callout':
      return isBlank(block.text) ? 'Unesite tekst napomene' : null;
    case 'table':
    case 'divider':
      return null;
  }
}

export function checkForPublish(post: { title: string; blocks: readonly Block[] }): PublishError[] {
  const errors: PublishError[] = [];
  if (isBlank(post.title)) errors.push({ field: 'title', message: 'Unesite naslov bloga' });
  if (post.blocks.length === 0) {
    errors.push({ field: 'blocks', message: 'Blog mora imati bar jedan blok' });
  }
  for (const block of post.blocks) {
    const message = blockError(block);
    if (message) errors.push({ blockId: block.id, message });
  }
  return errors;
}
