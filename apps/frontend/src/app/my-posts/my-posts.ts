import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatDialog } from '@angular/material/dialog';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { RouterLink } from '@angular/router';
import { PostStatus } from '@blog/shared';
import { confirm } from '../core/confirm-dialog/confirm-dialog';
import { MyPostsStore } from './my-posts.store';
import { PostSummary, STATUS_LABELS } from './post-summary';

@Component({
  selector: 'app-my-posts',
  imports: [
    DatePipe,
    MatButtonModule,
    MatCardModule,
    MatChipsModule,
    MatProgressBarModule,
    RouterLink,
  ],
  providers: [MyPostsStore],
  templateUrl: './my-posts.html',
  styleUrl: './my-posts.css',
})
export class MyPosts {
  protected readonly store = inject(MyPostsStore);
  private readonly dialog = inject(MatDialog);

  protected readonly statusLabels = STATUS_LABELS;
  protected readonly filters: { status: PostStatus | null; label: string }[] = [
    { status: null, label: 'Svi' },
    { status: 'draft', label: 'Nacrti' },
    { status: 'published', label: 'Objavljeni' },
    { status: 'removed', label: 'Uklonjeni' },
  ];

  constructor() {
    this.store.load(null);
  }

  protected async confirmDelete(post: PostSummary): Promise<void> {
    const confirmed = await confirm(this.dialog, {
      title: 'Brisanje bloga',
      message: `Blog „${post.title}“ biće trajno obrisan, zajedno sa verzijama, reakcijama i komentarima.`,
      action: 'Obriši',
    });
    if (confirmed) await this.store.delete(post);
  }
}
