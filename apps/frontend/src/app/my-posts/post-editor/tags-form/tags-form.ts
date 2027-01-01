import { COMMA, ENTER } from '@angular/cdk/keycodes';
import { Component, input, output, signal } from '@angular/core';
import { MatChipInputEvent, MatChipsModule } from '@angular/material/chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { LIMITS } from '@blog/shared';
import { Update } from '../updates';

@Component({
  selector: 'app-tags-form',
  imports: [MatChipsModule, MatFormFieldModule],
  templateUrl: './tags-form.html',
  styleUrl: './tags-form.css',
})
export class TagsForm {
  readonly tags = input.required<string[]>();
  readonly changed = output<Update<string[]>>();

  protected readonly limits = LIMITS.tags;
  protected readonly separatorCodes = [ENTER, COMMA];
  protected readonly error = signal<string | null>(null);

  protected add({ value, chipInput }: MatChipInputEvent): void {
    const tag = value.trim().toLowerCase().replace(/\s+/g, '-');
    this.error.set(tag ? this.validate(tag) : null);
    if (this.error()) return;
    chipInput.clear();
    if (tag) this.changed.emit((tags) => (tags.includes(tag) ? tags : [...tags, tag]));
  }

  protected remove(tag: string): void {
    this.error.set(null);
    this.changed.emit((tags) => tags.filter((other) => other !== tag));
  }

  private validate(tag: string): string | null {
    if (!this.limits.pattern.test(tag)) {
      return 'Tag sme da sadrži samo slova a-z, cifre i crtice';
    }
    if (this.tags().length >= this.limits.maxCount && !this.tags().includes(tag)) {
      return `Blog može imati najviše ${this.limits.maxCount} tagova`;
    }
    return null;
  }
}
