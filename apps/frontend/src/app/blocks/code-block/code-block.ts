import { Component, input } from '@angular/core';
import { CodeBlock } from '@blog/shared';

@Component({
  selector: 'app-code-block',
  imports: [],
  templateUrl: './code-block.html',
  styleUrl: './code-block.css',
})
export class CodeBlockView {
  readonly block = input.required<CodeBlock>();
}
