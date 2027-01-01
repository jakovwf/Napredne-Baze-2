import { Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { LIMITS, TableBlock } from '@blog/shared';
import { removeAt, replaceAt, Update } from '../updates';

export type Table = Pick<TableBlock, 'header' | 'rows'>;

@Component({
  selector: 'app-table-form',
  imports: [MatButtonModule],
  templateUrl: './table-form.html',
  styleUrl: './table-form.css',
})
export class TableForm {
  readonly table = input.required<Table>();
  readonly changed = output<Update<Table>>();

  protected readonly limits = LIMITS.table;

  protected setHeader(column: number, value: string): void {
    this.changed.emit(({ header, rows }) => ({ header: replaceAt(header, column, value), rows }));
  }

  protected setCell(row: number, column: number, value: string): void {
    this.changed.emit(({ header, rows }) => ({
      header,
      rows: replaceAt(rows, row, replaceAt(rows[row], column, value)),
    }));
  }

  protected addColumn(): void {
    this.changed.emit(({ header, rows }) => ({
      header: [...header, ''],
      rows: rows.map((row) => [...row, '']),
    }));
  }

  protected removeColumn(column: number): void {
    this.changed.emit(({ header, rows }) => ({
      header: removeAt(header, column),
      rows: rows.map((row) => removeAt(row, column)),
    }));
  }

  protected addRow(): void {
    this.changed.emit(({ header, rows }) => ({ header, rows: [...rows, header.map(() => '')] }));
  }

  protected removeRow(row: number): void {
    this.changed.emit(({ header, rows }) => ({ header, rows: removeAt(rows, row) }));
  }
}
