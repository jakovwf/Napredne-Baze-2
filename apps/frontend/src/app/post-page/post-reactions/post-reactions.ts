import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, concatMap, defer, EMPTY, finalize, pipe, tap } from 'rxjs';
import { AuthStore } from '../../auth/auth.store';
import { errorMessages } from '../../core/error-messages';
import { PublicPost, ReactionState } from '../../public-posts/public-post';
import { PublicPostsApi } from '../../public-posts/public-posts-api';
import { EmojiPicker } from '../emoji-picker/emoji-picker';

interface ReactionChange {
  emoji: string;
  add: boolean;
}

@Component({
  selector: 'app-post-reactions',
  imports: [EmojiPicker, RouterLink],
  templateUrl: './post-reactions.html',
  styleUrl: './post-reactions.css',
})
export class PostReactions {
  readonly post = input.required<PublicPost>();

  private readonly api = inject(PublicPostsApi);
  private readonly auth = inject(AuthStore);
  private readonly router = inject(Router);

  private readonly state = linkedSignal<ReactionState>(() => ({
    reactions: this.post().reactions,
    myReactions: this.post().myReactions ?? [],
  }));
  protected readonly reactions = computed(() => {
    const { reactions, myReactions } = this.state();
    return Object.entries(reactions).map(([emoji, count]) => ({
      emoji,
      count,
      mine: myReactions.includes(emoji),
    }));
  });
  protected readonly pending = signal<readonly string[]>([]);
  protected readonly errors = signal<string[]>([]);
  protected readonly sessionExpired = signal(false);
  protected readonly pickerOpen = signal(false);
  protected readonly loginParams = { returnUrl: this.router.url };

  // zahtevi idu jedan po jedan, da stariji odgovor ne pregazi noviji
  private readonly send = rxMethod<ReactionChange>(
    pipe(
      concatMap(({ emoji, add }) =>
        defer(() =>
          this.auth.isLoggedIn() ? this.api.react(this.post().slug, emoji, add) : EMPTY,
        ).pipe(
          tap((state) => this.state.set(state)),
          catchError((error) => {
            this.showError(error);
            return EMPTY;
          }),
          finalize(() => this.pending.update((list) => list.filter((item) => item !== emoji))),
        ),
      ),
    ),
  );

  protected toggle(emoji: string, mine: boolean): void {
    this.change({ emoji, add: !mine });
  }

  protected pick(emoji: string, opener: HTMLElement): void {
    this.close(opener);
    this.change({ emoji, add: true });
  }

  protected togglePicker(): void {
    if (this.auth.isLoggedIn()) this.pickerOpen.update((open) => !open);
    else this.goToLogin();
  }

  protected close(opener: HTMLElement): void {
    this.pickerOpen.set(false);
    opener.focus();
  }

  private change(change: ReactionChange): void {
    if (!this.auth.isLoggedIn()) {
      this.goToLogin();
      return;
    }
    if (this.pending().includes(change.emoji)) return;
    this.errors.set([]);
    this.pending.update((list) => [...list, change.emoji]);
    this.send(change);
  }

  private showError(error: unknown): void {
    const status = error instanceof HttpErrorResponse ? error.status : null;
    if (status === 401) {
      this.auth.expireSession();
      this.state.update(({ reactions }) => ({ reactions, myReactions: [] }));
      this.pickerOpen.set(false);
      this.sessionExpired.set(true);
    } else {
      this.errors.set(
        status === 404
          ? ['Blog više nije objavljen, pa reakcija nije sačuvana']
          : errorMessages(error),
      );
    }
  }

  private goToLogin(): void {
    this.router.navigate(['/prijava'], { queryParams: this.loginParams });
  }
}
