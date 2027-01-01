import { Component, inject, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Router } from '@angular/router';
import { LIMITS } from '@blog/shared';

@Component({
  selector: 'app-search-form',
  imports: [MatButtonModule, MatFormFieldModule, MatInputModule],
  templateUrl: './search-form.html',
  styleUrl: './search-form.css',
})
export class SearchForm {
  readonly query = input.required<string | null>();

  private readonly router = inject(Router);

  protected readonly maxLength = LIMITS.search.max;

  protected submit(event: Event, value: string): void {
    event.preventDefault();
    const q = value.trim();
    if (q) this.router.navigate(['/'], { queryParams: { q } });
    else if (this.query() !== null) this.router.navigate(['/']);
  }
}
