import { TextFieldModule } from '@angular/cdk/text-field';
import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTabsModule } from '@angular/material/tabs';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { BLOCK_TYPES, LIMITS } from '@blog/shared';
import { PostView } from '../../blocks/post-view/post-view';
import { confirm } from '../../core/confirm-dialog/confirm-dialog';
import { STATUS_LABELS } from '../post-summary';
import { BlockForm } from './block-form/block-form';
import { ImageUpload } from './image-upload/image-upload';
import { BLOCK_LABELS } from './new-block';
import { PostEditorStore } from './post-editor.store';
import { TagsForm } from './tags-form/tags-form';

@Component({
  selector: 'app-post-editor',
  imports: [
    BlockForm,
    ImageUpload,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatMenuModule,
    MatTabsModule,
    PostView,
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
  private readonly snackBar = inject(MatSnackBar);
  private readonly id = inject(ActivatedRoute).snapshot.params['id'] as string;

  protected readonly limits = LIMITS;
  protected readonly blockTypes = BLOCK_TYPES;
  protected readonly blockLabels = BLOCK_LABELS;
  protected readonly statusLabels = STATUS_LABELS;

  protected readonly tab = signal<'edit' | 'preview'>('edit');

  constructor() {
    this.store.load(this.id);
  }

  canLeave(): boolean | Promise<boolean> {
    return !this.hasUnsaved() || this.confirmDiscard('Napusti stranu');
  }

  protected async reload(): Promise<void> {
    if (!this.hasUnsaved() || (await this.confirmDiscard('Učitaj ponovo'))) {
      await this.store.load(this.id);
    }
  }

  protected warnBeforeUnload(event: BeforeUnloadEvent): void {
    if (this.hasUnsaved()) event.preventDefault();
  }

  protected async save(): Promise<void> {
    this.report(await this.store.save(), 'Izmene su sačuvane');
  }

  protected async publish(): Promise<void> {
    this.report(await this.store.publish(), 'Blog je objavljen');
  }

  protected async unpublish(): Promise<void> {
    this.report(await this.store.unpublish(), 'Blog je povučen u nacrt');
  }

  private report(succeeded: boolean, message: string): void {
    if (succeeded) this.snackBar.open(message, 'Zatvori', { duration: 3000 });
    else this.tab.set('edit');
  }

  private hasUnsaved(): boolean {
    return this.store.dirty() || this.store.uploading();
  }

  private confirmDiscard(action: string): Promise<boolean> {
    return confirm(this.dialog, {
      title: 'Nesačuvane izmene',
      message: 'Izmene koje niste sačuvali biće izgubljene.',
      action,
    });
  }
}
