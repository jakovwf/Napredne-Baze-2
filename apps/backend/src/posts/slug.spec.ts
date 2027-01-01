import { slugify, withSlugSuffix } from './slug';

describe('slugify', () => {
  it.each([
    ['Šta je replica set?', 'sta-je-replica-set'],
    ['Čaša, ćup, žaba i Đorđe', 'casa-cup-zaba-i-djordje'],
    ['Љубав, Његош, Џеп, Ђак и Ћуприја', 'ljubav-njegos-dzep-djak-i-cuprija'],
    ['абвгдђежзијклљмнњопрстћуфхцчџш', 'abvgddjezzijklljmnnjoprstcufhccdzs'],
    ['  --MongoDB 7 -- uvod!-- ', 'mongodb-7-uvod'],
    ['s\u030Cuma', 'suma'],
  ])('%s → %s', (title, slug) => {
    expect(slugify(title)).toBe(slug);
  });

  it('vraća "blog" kad ništa ne ostane', () => {
    expect(slugify('')).toBe('blog');
    expect(slugify('?! 🔥')).toBe('blog');
  });

  it('skraćuje na 80 znakova bez crtice na kraju', () => {
    expect(slugify('a'.repeat(100))).toBe('a'.repeat(80));
    expect(slugify(`${'a'.repeat(79)} b`)).toBe('a'.repeat(79));
  });
});

describe('withSlugSuffix', () => {
  it('dodaje sufiks i ostaje u 80 znakova', () => {
    expect(withSlugSuffix('moj-blog', 2)).toBe('moj-blog-2');
    expect(withSlugSuffix('a'.repeat(80), 10)).toBe(`${'a'.repeat(77)}-10`);
  });

  it('ne pravi dvostruku crticu kad skraćivanje padne na crticu', () => {
    expect(withSlugSuffix(`${'a'.repeat(77)}-bc`, 3)).toBe(`${'a'.repeat(77)}-3`);
  });
});
