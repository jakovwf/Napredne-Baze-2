import { Component, input, linkedSignal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { Params, RouterLink } from '@angular/router';
import { PostMeta } from '../../blocks/post-meta/post-meta';
import { TagList } from '../../blocks/tag-list/tag-list';
import { PublicPostCard } from '../../public-posts/public-post';

@Component({
  selector: 'app-post-card',
  imports: [MatCardModule, PostMeta, RouterLink, TagList],
  templateUrl: './post-card.html',
  styleUrl: './post-card.css',
})
export class PostCard {
  readonly post = input.required<PublicPostCard>();
  readonly listParams = input.required<Params>();

  protected readonly coverImageId = linkedSignal(() => this.post().coverImageId);
}
