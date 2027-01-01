import { DatePipe } from '@angular/common';
import { Component, input } from '@angular/core';

export interface PostMetaContent {
  authorName: string;
  publishedAt: string;
  readingMinutes: number;
}

@Component({
  selector: 'app-post-meta',
  imports: [DatePipe],
  templateUrl: './post-meta.html',
  styleUrl: './post-meta.css',
})
export class PostMeta {
  readonly post = input.required<PostMetaContent>();
}
