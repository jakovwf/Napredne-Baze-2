import { Component, inject } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Router, RouterLink } from '@angular/router';
import { LIMITS } from '@blog/shared';
import { MyPostsStore } from '../my-posts.store';

@Component({
  selector: 'app-new-post',
  imports: [ReactiveFormsModule, MatButtonModule, MatFormFieldModule, MatInputModule, RouterLink],
  providers: [MyPostsStore],
  templateUrl: './new-post.html',
  styleUrl: './new-post.css',
})
export class NewPost {
  protected readonly store = inject(MyPostsStore);
  private readonly router = inject(Router);

  protected readonly maxLength = LIMITS.title.max;
  protected readonly title = inject(NonNullableFormBuilder).control('', [
    Validators.required,
    Validators.pattern(/\S/),
  ]);

  protected async submit(): Promise<void> {
    if (this.title.invalid) {
      this.title.markAsTouched();
      return;
    }
    const id = await this.store.create(this.title.value);
    if (id) await this.router.navigate(['/moji-blogovi', id], { replaceUrl: true });
  }
}
