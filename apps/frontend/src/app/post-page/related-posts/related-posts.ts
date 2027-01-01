import { Component, inject, input, signal } from '@angular/core';
import { Params, RouterLink } from '@angular/router';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, of, pipe, switchMap, tap } from 'rxjs';
import { PostMeta } from '../../blocks/post-meta/post-meta';
import { PublicPostCard } from '../../public-posts/public-post';
import { PublicPostsApi } from '../../public-posts/public-posts-api';

@Component({
  selector: 'app-related-posts',
  imports: [PostMeta, RouterLink],
  templateUrl: './related-posts.html',
  styleUrl: './related-posts.css',
})
export class RelatedPosts {
  readonly slug = input.required<string>();
  readonly listParams = input.required<Params>();

  private readonly api = inject(PublicPostsApi);

  protected readonly posts = signal<PublicPostCard[]>([]);

  constructor() {
    // srodni blogovi su dodatak, pa se greška ne prikazuje
    const load = rxMethod<string>(
      pipe(
        switchMap((slug) => this.api.related(slug).pipe(catchError(() => of([])))),
        tap((posts) => this.posts.set(posts)),
      ),
    );
    load(this.slug);
  }
}
