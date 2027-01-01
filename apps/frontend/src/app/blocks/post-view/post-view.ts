import { Component, computed, input } from '@angular/core';
import { Block, ImageBlock } from '@blog/shared';
import { BlockRenderer } from '../block-renderer/block-renderer';
import { ImageBlockView } from '../image-block/image-block';

export interface PostViewContent {
  title: string;
  excerpt: string;
  tags: string[];
  coverImageId: string | null;
  blocks: Block[];
}

@Component({
  selector: 'app-post-view',
  imports: [BlockRenderer, ImageBlockView],
  templateUrl: './post-view.html',
  styleUrl: './post-view.css',
})
export class PostView {
  readonly post = input.required<PostViewContent>();

  protected readonly cover = computed<ImageBlock>(() => ({
    id: '',
    type: 'image',
    fileId: this.post().coverImageId,
    alt: '',
  }));
}
