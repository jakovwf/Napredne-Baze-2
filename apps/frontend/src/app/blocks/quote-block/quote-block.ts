import { Component, input } from '@angular/core';
import { QuoteBlock } from '@blog/shared';

@Component({
  selector: 'app-quote-block',
  imports: [],
  templateUrl: './quote-block.html',
  styleUrl: './quote-block.css',
})
export class QuoteBlockView {
  readonly block = input.required<QuoteBlock>();
}
