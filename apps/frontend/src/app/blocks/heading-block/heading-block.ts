import { Component, input } from '@angular/core';
import { HeadingBlock } from '@blog/shared';

@Component({
  selector: 'app-heading-block',
  imports: [],
  templateUrl: './heading-block.html',
  styleUrl: './heading-block.css',
})
export class HeadingBlockView {
  readonly block = input.required<HeadingBlock>();
}
