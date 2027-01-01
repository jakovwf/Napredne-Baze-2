import { Component, input } from '@angular/core';
import { ParagraphBlock } from '@blog/shared';

@Component({
  selector: 'app-paragraph-block',
  imports: [],
  templateUrl: './paragraph-block.html',
  styleUrl: './paragraph-block.css',
})
export class ParagraphBlockView {
  readonly block = input.required<ParagraphBlock>();
}
