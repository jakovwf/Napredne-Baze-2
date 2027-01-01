import { Component, output, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { normalizeEmoji } from '@blog/shared';

const COMMON_EMOJIS = [
  ...['👍', '👎', '❤️', '🔥', '🎉', '👏', '😂', '😮', '😢', '😡', '🤔', '😍'],
  ...['🙏', '💯', '🚀', '👀', '✅', '❌', '⭐', '💡', '🤝', '💪', '😎', '☕'],
];

@Component({
  selector: 'app-emoji-picker',
  imports: [MatButtonModule, MatFormFieldModule, MatInputModule],
  templateUrl: './emoji-picker.html',
  styleUrl: './emoji-picker.css',
})
export class EmojiPicker {
  readonly picked = output<string>();

  protected readonly emojis = COMMON_EMOJIS;
  protected readonly invalid = signal(false);

  protected submit(event: Event, value: string): void {
    event.preventDefault();
    const emoji = normalizeEmoji(value.trim());
    this.invalid.set(emoji === null);
    if (emoji !== null) this.picked.emit(emoji);
  }
}
