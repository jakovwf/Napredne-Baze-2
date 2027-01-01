import { BadRequestException } from '@nestjs/common';
import { ValidationError } from 'class-validator';

function messages(errors: ValidationError[], path = ''): string[] {
  return errors.flatMap((error) => {
    const property = path ? `${path}.${error.property}` : error.property;
    const own = Object.entries(error.constraints ?? {}).map(([name, message]) =>
      name === 'whitelistValidation'
        ? `Nedozvoljeno polje: ${property}`
        : path
          ? `${path}: ${message}`
          : message,
    );
    return [...own, ...messages(error.children ?? [], property)];
  });
}

export function validationException(errors: ValidationError[]): BadRequestException {
  return new BadRequestException(messages(errors));
}
