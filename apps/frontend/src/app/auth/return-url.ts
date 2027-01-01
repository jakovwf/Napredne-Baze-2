// samo putanja unutar aplikacije, da link za prijavu ne može da vodi na drugi sajt
export const safeReturnUrl = (value: unknown): string =>
  typeof value === 'string' && /^\/(?![/\\])/.test(value) ? value : '/';
