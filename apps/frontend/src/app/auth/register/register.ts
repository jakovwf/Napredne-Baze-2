import { Component, inject, input } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Router, RouterLink } from '@angular/router';
import { LIMITS } from '@blog/shared';
import { AuthStore } from '../auth.store';
import { safeReturnUrl } from '../return-url';

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatButtonModule, RouterLink],
  templateUrl: './register.html',
  styleUrl: './register.css',
})
export class Register {
  readonly returnUrl = input('/', { transform: safeReturnUrl });

  protected readonly store = inject(AuthStore);
  private readonly router = inject(Router);

  protected readonly form = inject(NonNullableFormBuilder).group({
    username: [
      '',
      [
        Validators.required,
        Validators.minLength(LIMITS.username.min),
        Validators.maxLength(LIMITS.username.max),
        Validators.pattern(new RegExp(LIMITS.username.pattern.source, 'i')),
      ],
    ],
    password: [
      '',
      [
        Validators.required,
        Validators.minLength(LIMITS.password.min),
        Validators.maxLength(LIMITS.password.max),
      ],
    ],
  });

  constructor() {
    this.store.clearErrors();
  }

  protected usernameError(): string {
    const errors = this.form.controls.username.errors;
    if (errors?.['required']) return 'Unesite korisničko ime';
    if (errors?.['pattern']) return 'Dozvoljena su slova, cifre i donja crta';
    return `Korisničko ime mora imati ${LIMITS.username.min} do ${LIMITS.username.max} znakova`;
  }

  protected passwordError(): string {
    if (this.form.controls.password.errors?.['required']) return 'Unesite lozinku';
    return `Lozinka mora imati ${LIMITS.password.min} do ${LIMITS.password.max} znakova`;
  }

  protected async submit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { username, password } = this.form.getRawValue();
    if (await this.store.register(username, password)) {
      await this.router.navigateByUrl(this.returnUrl(), { replaceUrl: true });
    }
  }
}
