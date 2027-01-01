import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, EMPTY, pipe, switchMap, tap } from 'rxjs';
import { errorMessages } from '../core/error-messages';
import { PublicPostCard, TagCount } from '../public-posts/public-post';
import { PublicPostsApi } from '../public-posts/public-posts-api';

interface HomeState {
  tag: string | null;
  posts: PublicPostCard[];
  nextCursor: string | null;
  loading: boolean;
  errors: string[];
  tags: TagCount[];
  tagsFailed: boolean;
}

const initialState: HomeState = {
  tag: null,
  posts: [],
  nextCursor: null,
  loading: false,
  errors: [],
  tags: [],
  tagsFailed: false,
};

export const HomeStore = signalStore(
  withState(initialState),
  withMethods((store, api = inject(PublicPostsApi)) => {
    // isti tok za filter i sledeću stranu, da promena filtera prekine započeto učitavanje
    const fetch = rxMethod<string | null>(
      pipe(
        tap(() => patchState(store, { loading: true, errors: [] })),
        switchMap((before) =>
          api.list(store.tag(), before).pipe(
            tap(({ posts, nextCursor }) =>
              patchState(store, {
                posts: before === null ? posts : [...store.posts(), ...posts],
                nextCursor,
                loading: false,
              }),
            ),
            catchError((error) => {
              patchState(store, { loading: false, errors: errorMessages(error) });
              return EMPTY;
            }),
          ),
        ),
      ),
    );

    return {
      load(tag: string | null): void {
        patchState(store, { tag, posts: [], nextCursor: null });
        fetch(null);
      },
      loadMore(): void {
        if (!store.loading()) fetch(store.nextCursor());
      },
      loadTags: rxMethod<void>(
        switchMap(() =>
          api.tags().pipe(
            tap((tags) => patchState(store, { tags })),
            catchError(() => {
              patchState(store, { tagsFailed: true });
              return EMPTY;
            }),
          ),
        ),
      ),
    };
  }),
);
