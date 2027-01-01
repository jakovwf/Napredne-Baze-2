import { Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { LIMITS } from '@blog/shared';
import { removeAt, replaceAt, Update } from '../updates';

@Component({
  selector: 'app-list-form',
  imports: [MatButtonModule],
  templateUrl: './list-form.html',
  styleUrl: './list-form.css',
})
export class ListForm {
  readonly items = input.required<string[]>();
  readonly changed = output<Update<string[]>>();

  protected readonly limits = LIMITS.list;

  protected set(index: number, value: string): void {
    this.changed.emit((items) => replaceAt(items, index, value));
  }

  protected add(): void {
    this.changed.emit((items) => [...items, '']);
  }

  protected remove(index: number): void {
    this.changed.emit((items) => removeAt(items, index));
  }
}
