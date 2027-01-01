import { inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { PostStatus } from '@blog/shared';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, EMPTY, firstValueFrom, Observable, pipe, switchMap, tap } from 'rxjs';
import { errorMessages } from '../core/error-messages';
import { PostSummary } from './post-summary';
import { PostsApi } from './posts-api';

interface MyPostsState {
  posts: PostSummary[];
  status: PostStatus | null;
  loading: boolean;
  errors: string[];
  busyId: string | null;
}

const initialState: MyPostsState = {
  posts: [],
  status: null,
  loading: false,
  errors: [],
  busyId: null,
};

export const MyPostsStore = signalStore(
  withState(initialState),
  withMethods((store, api = inject(PostsApi), snackBar = inject(MatSnackBar)) => {
    const load = rxMethod<PostStatus | null>(
      pipe(
        tap((status) => patchState(store, { status, loading: true, errors: [] })),
        switchMap((status) =>
          api.list(status).pipe(
            tap((posts) => patchState(store, { posts, loading: false })),
            catchError((error) => {
              patchState(store, { posts: [], loading: false, errors: errorMessages(error) });
              return EMPTY;
            }),
          ),
        ),
      ),
    );

    async function run(post: PostSummary, action: Observable<unknown>, success: string) {
      patchState(store, { busyId: post.id });
      try {
        await firstValueFrom(action);
        snackBar.open(success, 'Zatvori', { duration: 4000 });
      } catch (error) {
        snackBar.open(`${post.title}: ${errorMessages(error).join('. ')}`, 'Zatvori');
      } finally {
        patchState(store, { busyId: null });
        load(store.status());
      }
    }

    return {
      load,
      publish: (post: PostSummary) =>
        run(post, api.publish(post.id, post.version), 'Blog je objavljen'),
      unpublish: (post: PostSummary) =>
        run(post, api.unpublish(post.id), 'Blog je povučen u nacrt'),
      delete: (post: PostSummary) => run(post, api.delete(post.id), 'Blog je obrisan'),
      async create(title: string): Promise<string | null> {
        patchState(store, { loading: true, errors: [] });
        try {
          const { id } = await firstValueFrom(api.create(title));
          return id;
        } catch (error) {
          patchState(store, { errors: errorMessages(error) });
          return null;
        } finally {
          patchState(store, { loading: false });
        }
      },
    };
  }),
);
