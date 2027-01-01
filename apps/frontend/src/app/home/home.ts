import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { RouterLink } from '@angular/router';
import { HomeStore } from './home.store';
import { PostCard } from './post-card/post-card';

const VISIBLE_TAGS = 15;

@Component({
  selector: 'app-home',
  imports: [MatButtonModule, MatProgressBarModule, PostCard, RouterLink],
  providers: [HomeStore],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home {
  readonly tag = input(null, {
    transform: (value: string | string[] | undefined) => [value].flat()[0] || null,
  });

  protected readonly store = inject(HomeStore);
  protected readonly allTags = signal(false);
  protected readonly visibleTags = computed(() =>
    this.allTags() ? this.store.tags() : this.store.tags().slice(0, VISIBLE_TAGS),
  );

  constructor() {
    this.store.loadTags();
    effect(() => {
      const tag = this.tag();
      untracked(() => this.store.load(tag));
    });
  }
}
