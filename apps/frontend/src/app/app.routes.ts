import { Routes } from '@angular/router';
import { adminGuard } from './auth/admin-guard';
import { authGuard } from './auth/auth-guard';
import { guestGuard } from './auth/guest-guard';
import { unsavedChangesGuard } from './my-posts/unsaved-changes-guard';

export const routes: Routes = [
  { path: '', loadComponent: () => import('./home/home').then((m) => m.Home) },
  {
    path: 'blog/:slug',
    loadComponent: () => import('./post-page/post-page').then((m) => m.PostPage),
  },
  {
    path: 'prijava',
    canActivate: [guestGuard],
    loadComponent: () => import('./auth/login/login').then((m) => m.Login),
  },
  {
    path: 'registracija',
    canActivate: [guestGuard],
    loadComponent: () => import('./auth/register/register').then((m) => m.Register),
  },
  {
    path: 'moji-blogovi',
    canActivate: [authGuard],
    loadComponent: () => import('./my-posts/my-posts').then((m) => m.MyPosts),
  },
  {
    path: 'moji-blogovi/novi',
    canActivate: [authGuard],
    loadComponent: () => import('./my-posts/new-post/new-post').then((m) => m.NewPost),
  },
  {
    path: 'moji-blogovi/:id',
    canActivate: [authGuard],
    canDeactivate: [unsavedChangesGuard],
    loadComponent: () => import('./my-posts/post-editor/post-editor').then((m) => m.PostEditor),
  },
  {
    path: 'admin',
    canActivate: [adminGuard],
    loadComponent: () => import('./admin/admin').then((m) => m.Admin),
  },
  { path: '**', redirectTo: '' },
];
