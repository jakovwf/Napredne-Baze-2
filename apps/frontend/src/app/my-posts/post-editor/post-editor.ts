import { TextFieldModule } from '@angular/cdk/text-field';
import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { BLOCK_TYPES, LIMITS } from '@blog/shared';
import { BlockRenderer } from '../../blocks/block-renderer/block-renderer';
import { confirm } from '../../core/confirm-dialog/confirm-dialog';
import { STATUS_LABELS } from '../post-summary';
import { BlockForm } from './block-form/block-form';
import { BLOCK_LABELS } from './new-block';
import { PostEditorStore } from './post-editor.store';
import { TagsForm } from './tags-form/tags-form';

@Component({
  selector: 'app-post-editor',
  imports: [
    BlockForm,
    BlockRenderer,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatMenuModule,
    RouterLink,
    TagsForm,
    TextFieldModule,
  ],
  providers: [PostEditorStore],
  templateUrl: './post-editor.html',
  styleUrl: './post-editor.css',
  host: { '(window:beforeunload)': 'warnBeforeUnload($event)' },
})
export class PostEditor {
  protected readonly store = inject(PostEditorStore);
  private readonly dialog = inject(MatDialog);
  private readonly id = inject(ActivatedRoute).snapshot.params['id'] as string;

  protected readonly limits = LIMITS;
  protected readonly blockTypes = BLOCK_TYPES;
  protected readonly blockLabels = BLOCK_LABELS;
  protected readonly statusLabels = STATUS_LABELS;

  constructor() {
    this.store.load(this.id);
  }

  canLeave(): boolean | Promise<boolean> {
    return !this.store.dirty() || this.confirmDiscard('Napusti stranu');
  }

  protected async reload(): Promise<void> {
    if (!this.store.dirty() || (await this.confirmDiscard('Učitaj ponovo'))) {
      await this.store.load(this.id);
    }
  }

  protected warnBeforeUnload(event: BeforeUnloadEvent): void {
    if (this.store.dirty()) event.preventDefault();
  }

  private confirmDiscard(action: string): Promise<boolean> {
    return confirm(this.dialog, {
      title: 'Nesačuvane izmene',
      message: 'Izmene koje niste sačuvali biće izgubljene.',
      action,
    });
  }
}
