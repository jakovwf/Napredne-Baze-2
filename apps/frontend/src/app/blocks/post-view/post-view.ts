import { Component, computed, input } from '@angular/core';
import { Block, ImageBlock } from '@blog/shared';
import { BlockRenderer } from '../block-renderer/block-renderer';
import { ImageBlockView } from '../image-block/image-block';
import { PostMeta, PostMetaContent } from '../post-meta/post-meta';
import { TagList } from '../tag-list/tag-list';

export interface PostViewContent {
  title: string;
  excerpt: string;
  tags: string[];
  coverImageId: string | null;
  blocks: Block[];
}

@Component({
  selector: 'app-post-view',
  imports: [BlockRenderer, ImageBlockView, PostMeta, TagList],
  templateUrl: './post-view.html',
  styleUrl: './post-view.css',
})
export class PostView {
  readonly post = input.required<PostViewContent>();
  readonly meta = input<PostMetaContent>();

  protected readonly cover = computed<ImageBlock>(() => ({
    id: '',
    type: 'image',
    fileId: this.post().coverImageId,
    alt: '',
  }));
}
