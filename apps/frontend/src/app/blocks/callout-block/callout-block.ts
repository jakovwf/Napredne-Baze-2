import { Component, input } from '@angular/core';
import { CalloutBlock, CalloutVariant } from '@blog/shared';

@Component({
  selector: 'app-callout-block',
  imports: [],
  templateUrl: './callout-block.html',
  styleUrl: './callout-block.css',
})
export class CalloutBlockView {
  readonly block = input.required<CalloutBlock>();

  protected readonly labels: Record<CalloutVariant, string> = {
    info: 'Informacija',
    warning: 'Upozorenje',
    tip: 'Savet',
  };
}
