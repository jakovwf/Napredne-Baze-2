import { Component, input } from '@angular/core';
import { TableBlock } from '@blog/shared';

@Component({
  selector: 'app-table-block',
  imports: [],
  templateUrl: './table-block.html',
  styleUrl: './table-block.css',
})
export class TableBlockView {
  readonly block = input.required<TableBlock>();
}
