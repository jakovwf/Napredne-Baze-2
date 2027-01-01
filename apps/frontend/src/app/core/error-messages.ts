import { HttpErrorResponse } from '@angular/common/http';

export function errorMessages(error: unknown): string[] {
  if (!(error instanceof HttpErrorResponse)) return ['Došlo je do neočekivane greške'];
  if (error.status === 0) return ['Server nije dostupan, pokušajte ponovo'];
  if (error.status >= 500) return ['Došlo je do greške na serveru'];
  const message = error.error?.message;
  if (Array.isArray(message)) return [...new Set(message.map(String))];
  return [typeof message === 'string' ? message : 'Zahtev nije uspeo'];
}
