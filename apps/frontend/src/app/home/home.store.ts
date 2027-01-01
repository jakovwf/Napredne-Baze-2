import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, EMPTY, map, pipe, switchMap, tap } from 'rxjs';
import { errorMessages } from '../core/error-messages';
import { PublicPostCard, TagCount } from '../public-posts/public-post';
import { PublicPostsApi, SEARCH_PAGE_SIZE } from '../public-posts/public-posts-api';

export interface ListQuery {
  tag: string | null;
  q: string | null;
  page: number;
}

interface HomeState {
  query: ListQuery;
  posts: PublicPostCard[];
  nextCursor: string | null;
  total: number;
  loading: boolean;
  errors: string[];
  tags: TagCount[];
  tagsFailed: boolean;
}

const initialState: HomeState = {
  query: { tag: null, q: null, page: 1 },
  posts: [],
  nextCursor: null,
  total: 0,
  loading: false,
  errors: [],
  tags: [],
  tagsFailed: false,
};

export const HomeStore = signalStore(
  withState(initialState),
  withMethods((store, api = inject(PublicPostsApi)) => {
    function request(before: string | null) {
      const { tag, q, page } = store.query();
      if (q !== null) {
        return api
          .search(q, page)
          .pipe(map(({ posts, total }) => ({ posts, total, nextCursor: null })));
      }
      return api.list(tag, before).pipe(
        map(({ posts, nextCursor }) => ({
          posts: before === null ? posts : [...store.posts(), ...posts],
          total: 0,
          nextCursor,
        })),
      );
    }

    // isti tok za listu, pretragu i sledeću stranu, da nova adresa prekine započeto učitavanje
    const fetch = rxMethod<string | null>(
      pipe(
        tap(() => patchState(store, { loading: true, errors: [] })),
        switchMap((before) =>
          request(before).pipe(
            tap((result) => patchState(store, { ...result, loading: false })),
            catchError((error) => {
              patchState(store, { loading: false, errors: errorMessages(error) });
              return EMPTY;
            }),
          ),
        ),
      ),
    );

    return {
      load(query: ListQuery): void {
        patchState(store, { query, posts: [], nextCursor: null, total: 0 });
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

export const pageCount = (total: number): number => Math.ceil(total / SEARCH_PAGE_SIZE);
