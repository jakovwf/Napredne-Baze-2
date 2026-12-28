import { normalizeEmoji } from './emoji';

describe('normalizeEmoji', () => {
  it('prihvata običan, složen i zastavu', () => {
    expect(normalizeEmoji('👍')).toBe('👍');
    expect(normalizeEmoji('👍🏽')).toBe('👍🏽');
    expect(normalizeEmoji('🇷🇸')).toBe('🇷🇸');
    expect(normalizeEmoji('👨‍👩‍👧')).toBe('👨‍👩‍👧');
  });

  it('svodi oblik bez selektora na oblik sa selektorom', () => {
    expect(normalizeEmoji('❤')).toBe('❤️');
    expect(normalizeEmoji('❤️')).toBe('❤️');
  });

  it('odbija prazan unos, tekst i više emoji-ja', () => {
    expect(normalizeEmoji('')).toBeNull();
    expect(normalizeEmoji('a')).toBeNull();
    expect(normalizeEmoji('1')).toBeNull();
    expect(normalizeEmoji('👍👍')).toBeNull();
    expect(normalizeEmoji('👍a')).toBeNull();
  });
});
