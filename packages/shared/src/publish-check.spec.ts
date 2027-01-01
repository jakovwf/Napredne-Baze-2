import { Block } from './blocks';
import { checkForPublish } from './publish-check';

const check = (...blocks: Block[]) => checkForPublish({ title: 'Naslov', blocks });

describe('checkForPublish', () => {
  it('prihvata popunjen blog, uz prazne ćelije tabele i neobavezna polja', () => {
    expect(
      check(
        { id: 'b1', type: 'h2', text: 'Uvod' },
        { id: 'b2', type: 'p', text: 'Tekst' },
        { id: 'b3', type: 'ul', items: ['a'] },
        { id: 'b4', type: 'quote', text: 'Citat' },
        { id: 'b5', type: 'code', lang: '', code: 'x' },
        { id: 'b6', type: 'table', header: [''], rows: [['']] },
        { id: 'b7', type: 'image', fileId: 'f1', alt: '' },
        { id: 'b8', type: 'callout', variant: 'tip', text: 'Savet' },
        { id: 'b9', type: 'divider' },
      ),
    ).toEqual([]);
  });

  it('prijavljuje prazan naslov i blog bez blokova kao greške bloga', () => {
    expect(checkForPublish({ title: ' \n', blocks: [] })).toEqual([
      { field: 'title', message: expect.any(String) },
      { field: 'blocks', message: expect.any(String) },
    ]);
  });

  it.each<Block>([
    { id: 'b1', type: 'h1', text: '' },
    { id: 'b1', type: 'p', text: ' \t\n' },
    { id: 'b1', type: 'ul', items: [] },
    { id: 'b1', type: 'ol', items: ['a', ' '] },
    { id: 'b1', type: 'quote', text: ' ', cite: 'Autor' },
    { id: 'b1', type: 'code', lang: 'ts', code: '\n' },
    { id: 'b1', type: 'image', fileId: null, alt: 'opis' },
    { id: 'b1', type: 'callout', variant: 'info', text: '' },
  ])('odbija nepopunjen blok tipa $type', (block) => {
    expect(check(block)).toEqual([{ blockId: 'b1', message: expect.any(String) }]);
  });

  it('vraća greške svih neispravnih blokova, redom', () => {
    const errors = check(
      { id: 'b1', type: 'p', text: '' },
      { id: 'b2', type: 'p', text: 'Tekst' },
      { id: 'b3', type: 'code', lang: 'ts', code: '' },
    );
    expect(errors).toMatchObject([{ blockId: 'b1' }, { blockId: 'b3' }]);
  });
});
