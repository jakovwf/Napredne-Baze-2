export const LIMITS = {
  username: { min: 3, max: 30, pattern: /^[a-z0-9_]+$/ },
  password: { min: 8, max: 72 },
  title: { max: 200 },
  excerpt: { max: 300 },
  slug: { max: 80 },
  tags: { maxCount: 10, maxLength: 30, pattern: /^[a-z0-9-]+$/ },
  blocks: { maxCount: 200, idMaxLength: 64 },
  heading: { max: 200 },
  paragraph: { max: 5000 },
  list: { maxItems: 50, maxItemLength: 500 },
  quote: { max: 1000, citeMax: 100 },
  code: { langMax: 30, max: 20000 },
  table: { minColumns: 1, maxColumns: 10, maxRows: 100, maxCellLength: 300 },
  image: { altMax: 200, captionMax: 200, maxBytes: 5 * 1024 * 1024 },
  callout: { max: 1000 },
  removedReason: { min: 1, max: 300 },
  search: { max: 100 },
  comment: { min: 1, max: 1000 },
  reactions: { maxDistinctEmojis: 20 },
} as const;

export const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const;
export type ImageType = (typeof IMAGE_TYPES)[number];

export const WORDS_PER_MINUTE = 200;
