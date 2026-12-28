import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { computed, inject } from '@angular/core';
import { AuthUser } from '@blog/shared';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';

interface AuthState {
  user: AuthUser | null;
  loaded: boolean;
  busy: boolean;
  errors: string[];
}

const initialState: AuthState = { user: null, loaded: false, busy: false, errors: [] };

function errorMessages(error: unknown): string[] {
  if (!(error instanceof HttpErrorResponse)) return ['Došlo je do neočekivane greške'];
  if (error.status === 0) return ['Server nije dostupan, pokušajte ponovo'];
  if (error.status >= 500) return ['Došlo je do greške na serveru'];
  const message = error.error?.message;
  if (Array.isArray(message)) return message.map(String);
  return [typeof message === 'string' ? message : 'Zahtev nije uspeo'];
}

export const AuthStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed(({ user }) => ({
    isLoggedIn: computed(() => user() !== null),
    isAdmin: computed(() => user()?.role === 'admin'),
  })),
  withMethods((store, http = inject(HttpClient)) => {
    async function authenticate(path: string, body: object): Promise<boolean> {
      patchState(store, { busy: true, errors: [] });
      try {
        const user = await firstValueFrom(http.post<AuthUser>(`/api/auth/${path}`, body));
        patchState(store, { user, busy: false });
        return true;
      } catch (error) {
        patchState(store, { busy: false, errors: errorMessages(error) });
        return false;
      }
    }

    return {
      async load(): Promise<void> {
        try {
          const user = await firstValueFrom(http.get<AuthUser>('/api/auth/me'));
          patchState(store, { user, loaded: true });
        } catch {
          patchState(store, { user: null, loaded: true });
        }
      },
      login: (username: string, password: string) => authenticate('login', { username, password }),
      register: (username: string, password: string) =>
        authenticate('register', { username, password }),
      async logout(): Promise<void> {
        try {
          await firstValueFrom(http.post<void>('/api/auth/logout', {}));
        } finally {
          patchState(store, { user: null, errors: [] });
        }
      },
      clearErrors(): void {
        patchState(store, { errors: [] });
      },
    };
  }),
);
