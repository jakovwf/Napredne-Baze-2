// izmena kao funkcija, da dve brze izmene ne krenu od istog starog stanja
export type Update<T> = (current: T) => T;

export const replaceAt = <T>(list: T[], index: number, value: T): T[] =>
  list.map((item, i) => (i === index ? value : item));

export const removeAt = <T>(list: T[], index: number): T[] => list.filter((_, i) => i !== index);
