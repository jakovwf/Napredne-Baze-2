import { CALLOUT_VARIANTS, HEADING_TYPES, LIMITS, LIST_TYPES } from '@blog/shared';

type Schema = Record<string, unknown>;

const str = (maxLength: number): Schema => ({ bsonType: 'string', maxLength });
const strings = (maxItems: number, maxLength: number): Schema => ({
  bsonType: 'array',
  maxItems,
  items: str(maxLength),
});

function block(type: string | readonly string[], fields: Schema, required: string[]): Schema {
  return {
    bsonType: 'object',
    required: ['id', 'type', ...required],
    additionalProperties: false,
    properties: {
      id: { bsonType: 'string', minLength: 1, maxLength: LIMITS.blocks.idMaxLength },
      type: { enum: typeof type === 'string' ? [type] : [...type] },
      ...fields,
    },
  };
}

export const blockSchema: Schema = {
  oneOf: [
    block(HEADING_TYPES, { text: str(LIMITS.heading.max) }, ['text']),
    block('p', { text: str(LIMITS.paragraph.max) }, ['text']),
    block(LIST_TYPES, { items: strings(LIMITS.list.maxItems, LIMITS.list.maxItemLength) }, [
      'items',
    ]),
    block('quote', { text: str(LIMITS.quote.max), cite: str(LIMITS.quote.citeMax) }, ['text']),
    block('code', { lang: str(LIMITS.code.langMax), code: str(LIMITS.code.max) }, ['lang', 'code']),
    block(
      'table',
      {
        header: {
          ...strings(LIMITS.table.maxColumns, LIMITS.table.maxCellLength),
          minItems: LIMITS.table.minColumns,
        },
        rows: {
          bsonType: 'array',
          maxItems: LIMITS.table.maxRows,
          items: strings(LIMITS.table.maxColumns, LIMITS.table.maxCellLength),
        },
      },
      ['header', 'rows'],
    ),
    block(
      'image',
      {
        fileId: { bsonType: ['objectId', 'null'] },
        alt: str(LIMITS.image.altMax),
        caption: str(LIMITS.image.captionMax),
      },
      ['fileId', 'alt'],
    ),
    block('callout', { variant: { enum: [...CALLOUT_VARIANTS] }, text: str(LIMITS.callout.max) }, [
      'variant',
      'text',
    ]),
    block('divider', {}, []),
  ],
};

export const blocksSchema: Schema = {
  bsonType: 'array',
  maxItems: LIMITS.blocks.maxCount,
  items: blockSchema,
};
