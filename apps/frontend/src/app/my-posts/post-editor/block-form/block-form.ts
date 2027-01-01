import { TextFieldModule } from '@angular/cdk/text-field';
import { Component, computed, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { Block, CalloutVariant, LIMITS } from '@blog/shared';
import { ImageUpload } from '../image-upload/image-upload';
import { ListForm } from '../list-form/list-form';
import { BLOCK_LABELS } from '../new-block';
import { Table, TableForm } from '../table-form/table-form';
import { Update } from '../updates';

interface BlockFields {
  text?: string;
  cite?: string;
  lang?: string;
  code?: string;
  fileId?: string | null;
  alt?: string;
  caption?: string;
  variant?: CalloutVariant;
}

@Component({
  selector: 'app-block-form',
  imports: [
    ImageUpload,
    ListForm,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    TableForm,
    TextFieldModule,
  ],
  templateUrl: './block-form.html',
  styleUrl: './block-form.css',
})
export class BlockForm {
  readonly block = input.required<Block>();
  readonly first = input.required<boolean>();
  readonly last = input.required<boolean>();
  readonly errors = input<string[]>([]);
  readonly changed = output<Update<Block>>();
  readonly moved = output<-1 | 1>();
  readonly removed = output<void>();

  protected readonly limits = LIMITS;
  protected readonly label = computed(() => BLOCK_LABELS[this.block().type]);
  protected readonly variants: { value: CalloutVariant; label: string }[] = [
    { value: 'info', label: 'Informacija' },
    { value: 'warning', label: 'Upozorenje' },
    { value: 'tip', label: 'Savet' },
  ];

  protected patch(fields: BlockFields): void {
    this.changed.emit((block) => ({ ...block, ...fields }) as Block);
  }

  protected updateItems(update: Update<string[]>): void {
    this.changed.emit((block) =>
      'items' in block ? { ...block, items: update(block.items) } : block,
    );
  }

  protected updateTable(update: Update<Table>): void {
    this.changed.emit((block) => (block.type === 'table' ? { ...block, ...update(block) } : block));
  }

  // pomeranje premešta blok u dom-u, pa dugme izgubi fokus
  protected move(step: -1 | 1, event: Event): void {
    const button = event.currentTarget as HTMLElement;
    this.moved.emit(step);
    setTimeout(() => button.focus());
  }
}
