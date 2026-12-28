const SINGLE_EMOJI = new RegExp('^\\p{RGI_Emoji}$', 'v');
const VARIATION_SELECTOR = '️';

export function normalizeEmoji(input: string): string | null {
  if (SINGLE_EMOJI.test(input)) {
    return input;
  }
  const withSelector = input + VARIATION_SELECTOR;
  return SINGLE_EMOJI.test(withSelector) ? withSelector : null;
}
