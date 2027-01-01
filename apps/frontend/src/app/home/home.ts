import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Params, RouterLink } from '@angular/router';
import { HomeStore, pageCount } from './home.store';
import { PostCard } from './post-card/post-card';
import { SearchForm } from './search-form/search-form';

const VISIBLE_TAGS = 15;

type QueryParam = string | string[] | undefined;

const firstValue = (value: QueryParam): string | null => [value].flat()[0]?.trim() || null;

function pageNumber(value: QueryParam): number {
  const page = Number(firstValue(value));
  return Number.isInteger(page) && page > 0 ? page : 1;
}

@Component({
  selector: 'app-home',
  imports: [MatButtonModule, MatProgressBarModule, PostCard, RouterLink, SearchForm],
  providers: [HomeStore],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home {
  readonly tag = input(null, { transform: firstValue });
  readonly q = input(null, { transform: firstValue });
  readonly page = input(1, { transform: pageNumber });

  protected readonly store = inject(HomeStore);
  protected readonly allTags = signal(false);
  protected readonly visibleTags = computed(() =>
    this.allTags() ? this.store.tags() : this.store.tags().slice(0, VISIBLE_TAGS),
  );
  protected readonly pages = computed(() => pageCount(this.store.total()));
  protected readonly previousPage = computed(() => Math.min(this.page() - 1, this.pages()));
  // pretraga ima prednost nad tagom iz adrese
  protected readonly activeTag = computed(() => (this.q() === null ? this.tag() : null));
  protected readonly listParams = computed<Params>(() =>
    this.q() === null ? { tag: this.tag() } : { q: this.q(), page: this.page() },
  );

  constructor() {
    this.store.loadTags();
    effect(() => {
      const query = { tag: this.activeTag(), q: this.q(), page: this.page() };
      untracked(() => this.store.load(query));
    });
  }
}
