import { LIMITS } from '@blog/shared';
import { Transform } from 'class-transformer';
import { IsString, Length, Matches } from 'class-validator';

const lowerCase = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;

export class RegisterDto {
  @Transform(lowerCase)
  @IsString({ message: 'Korisničko ime je obavezno' })
  @Length(LIMITS.username.min, LIMITS.username.max, {
    message: `Korisničko ime mora imati ${LIMITS.username.min} do ${LIMITS.username.max} znakova`,
  })
  @Matches(LIMITS.username.pattern, {
    message: 'Korisničko ime sme da sadrži samo mala slova, cifre i donju crtu',
  })
  username!: string;

  @IsString({ message: 'Lozinka je obavezna' })
  @Length(LIMITS.password.min, LIMITS.password.max, {
    message: `Lozinka mora imati ${LIMITS.password.min} do ${LIMITS.password.max} znakova`,
  })
  password!: string;
}

export class LoginDto {
  @Transform(lowerCase)
  @IsString({ message: 'Korisničko ime je obavezno' })
  @Length(1, LIMITS.username.max, { message: 'Korisničko ime je obavezno' })
  username!: string;

  @IsString({ message: 'Lozinka je obavezna' })
  @Length(1, LIMITS.password.max, { message: 'Lozinka je obavezna' })
  password!: string;
}
