import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-tag-list',
  imports: [RouterLink],
  templateUrl: './tag-list.html',
  styleUrl: './tag-list.css',
})
export class TagList {
  readonly tags = input.required<string[]>();
  readonly linked = input(false);
}
