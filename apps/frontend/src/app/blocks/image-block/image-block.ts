import { Component, computed, input, linkedSignal } from '@angular/core';
import { ImageBlock } from '@blog/shared';

@Component({
  selector: 'app-image-block',
  imports: [],
  templateUrl: './image-block.html',
  styleUrl: './image-block.css',
})
export class ImageBlockView {
  readonly block = input.required<ImageBlock>();

  protected readonly fileId = computed(() => this.block().fileId);
  protected readonly failed = linkedSignal({ source: this.fileId, computation: () => false });
}
