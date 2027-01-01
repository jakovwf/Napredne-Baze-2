import { HttpErrorResponse } from '@angular/common/http';
import { Location } from '@angular/common';
import { Component, DestroyRef, inject, input, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Title } from '@angular/platform-browser';
import { Params, RouterLink } from '@angular/router';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, EMPTY, pipe, switchMap, tap } from 'rxjs';
import { PostView } from '../blocks/post-view/post-view';
import { errorMessages } from '../core/error-messages';
import { PublicPost } from '../public-posts/public-post';
import { PublicPostsApi } from '../public-posts/public-posts-api';
import { PostReactions } from './post-reactions/post-reactions';
import { RelatedPosts } from './related-posts/related-posts';

@Component({
  selector: 'app-post-page',
  imports: [
    MatButtonModule,
    MatProgressBarModule,
    PostReactions,
    PostView,
    RelatedPosts,
    RouterLink,
  ],
  templateUrl: './post-page.html',
  styleUrl: './post-page.css',
})
export class PostPage {
  readonly slug = input.required<string>();

  private readonly api = inject(PublicPostsApi);
  private readonly title = inject(Title);

  protected readonly post = signal<PublicPost | null>(null);
  protected readonly notFound = signal(false);
  protected readonly errors = signal<string[]>([]);
  // filter ili pretraga sa koje je blog otvoren
  protected readonly listParams =
    (inject(Location).getState() as { listParams?: Params } | null)?.listParams ?? {};

  protected readonly load = rxMethod<string>(
    pipe(
      tap(() => {
        this.post.set(null);
        this.notFound.set(false);
        this.errors.set([]);
      }),
      switchMap((slug) =>
        this.api.get(slug).pipe(
          tap((post) => {
            this.post.set(post);
            this.title.setTitle(post.title);
          }),
          catchError((error) => {
            if (error instanceof HttpErrorResponse && error.status === 404) {
              this.notFound.set(true);
              this.title.setTitle('Blog ne postoji');
            } else {
              this.errors.set(errorMessages(error));
            }
            return EMPTY;
          }),
        ),
      ),
    ),
  );

  constructor() {
    const appTitle = this.title.getTitle();
    inject(DestroyRef).onDestroy(() => this.title.setTitle(appTitle));
    this.load(this.slug);
  }
}
