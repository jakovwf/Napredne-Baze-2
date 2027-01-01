import { Component, input } from '@angular/core';
import { ListBlock } from '@blog/shared';

@Component({
  selector: 'app-list-block',
  imports: [],
  templateUrl: './list-block.html',
  styleUrl: './list-block.css',
})
export class ListBlockView {
  readonly block = input.required<ListBlock>();
}
