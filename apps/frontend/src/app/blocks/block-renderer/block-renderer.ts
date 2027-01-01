import { Component, input } from '@angular/core';
import { Block } from '@blog/shared';
import { CalloutBlockView } from '../callout-block/callout-block';
import { CodeBlockView } from '../code-block/code-block';
import { DividerBlockView } from '../divider-block/divider-block';
import { HeadingBlockView } from '../heading-block/heading-block';
import { ImageBlockView } from '../image-block/image-block';
import { ListBlockView } from '../list-block/list-block';
import { ParagraphBlockView } from '../paragraph-block/paragraph-block';
import { QuoteBlockView } from '../quote-block/quote-block';
import { TableBlockView } from '../table-block/table-block';

@Component({
  selector: 'app-block-renderer',
  imports: [
    CalloutBlockView,
    CodeBlockView,
    DividerBlockView,
    HeadingBlockView,
    ImageBlockView,
    ListBlockView,
    ParagraphBlockView,
    QuoteBlockView,
    TableBlockView,
  ],
  templateUrl: './block-renderer.html',
  styleUrl: './block-renderer.css',
})
export class BlockRenderer {
  readonly blocks = input.required<readonly Block[]>();
}
