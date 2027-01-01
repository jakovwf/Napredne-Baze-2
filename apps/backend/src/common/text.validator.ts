import { ValidateBy } from 'class-validator';

// mongo broji unicode znakove, a ne utf-16 jedinice kao length
const hasLength = (value: unknown, min: number, max: number): boolean => {
  if (typeof value !== 'string') return false;
  const { length } = [...value];
  return length >= min && length <= max;
};

const isTextList = (value: unknown, minItems: number, maxItems: number, maxLength: number) =>
  Array.isArray(value) &&
  value.length >= minItems &&
  value.length <= maxItems &&
  value.every((item) => hasLength(item, 0, maxLength));

export function IsText(
  max: number,
  min = 0,
  message = `Polje $property mora biti tekst dužine ${min} do ${max} znakova`,
): PropertyDecorator {
  return ValidateBy(
    { name: 'isText', validator: { validate: (value) => hasLength(value, min, max) } },
    { message },
  );
}

export function IsTextList(maxItems: number, maxLength: number, minItems = 0): PropertyDecorator {
  return ValidateBy(
    {
      name: 'isTextList',
      validator: { validate: (value) => isTextList(value, minItems, maxItems, maxLength) },
    },
    {
      message: `Polje $property mora imati ${minItems} do ${maxItems} tekstova, svaki do ${maxLength} znakova`,
    },
  );
}

export function IsTextTable(
  maxRows: number,
  maxColumns: number,
  maxLength: number,
): PropertyDecorator {
  return ValidateBy(
    {
      name: 'isTextTable',
      validator: {
        validate: (value) =>
          Array.isArray(value) &&
          value.length <= maxRows &&
          value.every((row) => isTextList(row, 0, maxColumns, maxLength)),
      },
    },
    {
      message: `Polje $property mora imati do ${maxRows} redova i ${maxColumns} kolona, ćelije do ${maxLength} znakova`,
    },
  );
}
