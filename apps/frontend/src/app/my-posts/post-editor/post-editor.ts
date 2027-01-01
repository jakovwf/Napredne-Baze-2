import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { BlockRenderer } from '../../blocks/block-renderer/block-renderer';
import { errorMessages } from '../../core/error-messages';
import { PostDetails } from '../post-summary';
import { PostsApi } from '../posts-api';

@Component({
  selector: 'app-post-editor',
  imports: [BlockRenderer, RouterLink],
  templateUrl: './post-editor.html',
  styleUrl: './post-editor.css',
})
export class PostEditor {
  protected readonly post = signal<PostDetails | null>(null);
  protected readonly errors = signal<string[]>([]);

  constructor() {
    const id = inject(ActivatedRoute).snapshot.params['id'] as string;
    inject(PostsApi)
      .get(id)
      .pipe(takeUntilDestroyed())
      .subscribe({
        next: (post) => this.post.set(post),
        error: (error) => this.errors.set(errorMessages(error)),
      });
  }
}
