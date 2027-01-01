import { HttpEventType } from '@angular/common/http';
import { Component, computed, DestroyRef, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { IMAGE_TYPES, ImageBlock, LIMITS } from '@blog/shared';
import { finalize } from 'rxjs';
import { ImageBlockView } from '../../../blocks/image-block/image-block';
import { errorMessages } from '../../../core/error-messages';
import { MediaApi } from '../../media-api';
import { PostEditorStore } from '../post-editor.store';

const MAX_MEGABYTES = LIMITS.image.maxBytes / 1024 / 1024;

function fileError(file: File): string | null {
  if (!(IMAGE_TYPES as readonly string[]).includes(file.type)) {
    return 'Dozvoljene su samo png, jpg i webp slike';
  }
  if (file.size > LIMITS.image.maxBytes) return `Slika sme da ima najviše ${MAX_MEGABYTES} MB`;
  return null;
}

@Component({
  selector: 'app-image-upload',
  imports: [ImageBlockView, MatButtonModule, MatProgressBarModule],
  templateUrl: './image-upload.html',
  styleUrl: './image-upload.css',
})
export class ImageUpload {
  readonly fileId = input.required<string | null>();
  readonly alt = input('');
  readonly changed = output<string | null>();

  private readonly api = inject(MediaApi);
  private readonly store = inject(PostEditorStore);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly accept = IMAGE_TYPES.join(',');
  protected readonly progress = signal<number | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly preview = computed<ImageBlock>(() => ({
    id: '',
    type: 'image',
    fileId: this.fileId(),
    alt: this.alt(),
  }));

  protected select(field: HTMLInputElement): void {
    const file = field.files?.[0];
    field.value = '';
    if (!file) return;
    this.error.set(fileError(file));
    if (this.error() === null) this.upload(file);
  }

  protected remove(): void {
    this.error.set(null);
    this.changed.emit(null);
  }

  private upload(file: File): void {
    this.progress.set(0);
    this.store.changeUploads(1);
    this.api
      .upload(file)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          this.progress.set(null);
          this.store.changeUploads(-1);
        }),
      )
      .subscribe({
        next: (event) => {
          if (event.type === HttpEventType.UploadProgress && event.total) {
            this.progress.set(Math.round((100 * event.loaded) / event.total));
          } else if (event.type === HttpEventType.Response && event.body) {
            this.changed.emit(event.body.id);
          }
        },
        error: (error) => this.error.set(errorMessages(error).join('. ')),
      });
  }
}
