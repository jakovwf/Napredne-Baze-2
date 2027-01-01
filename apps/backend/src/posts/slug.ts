import { LIMITS } from '@blog/shared';

const FALLBACK_SLUG = 'blog';

const CYRILLIC = 'абвгдежзијклмнопрстћуфхцчш';
const LATIN = 'abvgdežzijklmnoprstćufhcčš';

const REPLACEMENTS = new Map<string, string>([
  ...[...CYRILLIC].map((letter, i): [string, string] => [letter, LATIN[i]]),
  ['ђ', 'đ'],
  ['љ', 'lj'],
  ['њ', 'nj'],
  ['џ', 'dž'],
]);

const DIACRITICS: Record<string, string> = { š: 's', č: 'c', ć: 'c', ž: 'z', đ: 'dj' };

const cut = (slug: string, length: number): string => slug.slice(0, length).replace(/-+$/, '');

export function slugify(title: string): string {
  const latin = [...title.normalize('NFC').toLowerCase()]
    .map((letter) => REPLACEMENTS.get(letter) ?? letter)
    .join('');
  const slug = latin
    .replace(/[ščćžđ]/g, (letter) => DIACRITICS[letter])
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-/, '');
  return cut(slug, LIMITS.slug.max) || FALLBACK_SLUG;
}

export function withSlugSuffix(slug: string, number: number): string {
  const suffix = `-${number}`;
  return cut(slug, LIMITS.slug.max - suffix.length) + suffix;
}
