import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthStore } from './auth.store';

export const adminGuard: CanActivateFn = () => {
  const store = inject(AuthStore);
  if (store.isAdmin()) return true;
  return inject(Router).createUrlTree([store.isLoggedIn() ? '/' : '/prijava']);
};
