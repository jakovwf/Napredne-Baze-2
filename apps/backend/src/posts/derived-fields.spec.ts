import { WORDS_PER_MINUTE } from '@blog/shared';
import { deriveFields } from './derived-fields';

describe('deriveFields', () => {
  it('skuplja tekst svih blokova osim koda i slika', () => {
    const { plainText, stats } = deriveFields([
      { id: 'b1', type: 'h2', text: 'Uvod' },
      { id: 'b2', type: 'p', text: ' Prvi  paragraf ' },
      { id: 'b3', type: 'ul', items: ['stavka', ''] },
      { id: 'b4', type: 'quote', text: 'Citat', cite: 'Autor' },
      { id: 'b5', type: 'callout', variant: 'tip', text: 'Savet' },
      { id: 'b6', type: 'table', header: ['Pojam', 'Opis'], rows: [['primary', 'glavni čvor']] },
      { id: 'b7', type: 'code', lang: 'ts', code: 'const tajna = 1;' },
      { id: 'b8', type: 'image', fileId: 'f1', alt: 'alternativa', caption: 'potpis' },
      { id: 'b9', type: 'divider' },
      { id: 'b10', type: 'p', text: '' },
    ]);

    expect(plainText.split('\n')).toEqual([
      'Uvod',
      'Prvi  paragraf',
      'stavka',
      'Citat',
      'Autor',
      'Savet',
      'Pojam',
      'Opis',
      'primary',
      'glavni čvor',
    ]);
    expect(stats).toEqual({
      blockCount: 10,
      wordCount: 12,
      readingMinutes: 1,
      blockTypes: {
        h2: 1,
        p: 2,
        ul: 1,
        quote: 1,
        callout: 1,
        table: 1,
        code: 1,
        image: 1,
        divider: 1,
      },
    });
  });

  it('prazan nacrt ima nula reči i najmanje jedan minut čitanja', () => {
    expect(deriveFields([])).toEqual({
      plainText: '',
      stats: { blockCount: 0, wordCount: 0, readingMinutes: 1, blockTypes: {} },
    });
  });

  it('vreme čitanja zaokružuje naviše', () => {
    const minutes = (words: number) =>
      deriveFields([{ id: 'b1', type: 'p', text: 'reč '.repeat(words) }]).stats.readingMinutes;
    expect(minutes(WORDS_PER_MINUTE)).toBe(1);
    expect(minutes(WORDS_PER_MINUTE + 1)).toBe(2);
  });
});
