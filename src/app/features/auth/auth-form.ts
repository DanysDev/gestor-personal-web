import { Component, inject, input, output, effect } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Button } from '../../shared/ui/button';

@Component({
  selector: 'app-auth-form',
  imports: [ReactiveFormsModule, Button],
  template: `
    <form [formGroup]="form" (ngSubmit)="onSubmit()" class="auth-form">
      @if (showName) {
        <label>
          <span>Nombre</span>
          <input type="text" formControlName="name" autocomplete="name" placeholder="Tu nombre" />
        </label>
      }

      <label>
        <span>Email</span>
        <input
          type="email"
          formControlName="email"
          autocomplete="email"
          placeholder="tu@email.com"
        />
      </label>

      @if (showPassword) {
        <label>
          <span>Password</span>
          <input
            type="password"
            formControlName="password"
            autocomplete="current-password"
            [placeholder]="passwordPlaceholder()"
          />
        </label>
      }

      @if (mode() === 'login') {
        <label class="remember-row">
          <input type="checkbox" checked />
          <span>Recordar sesion</span>
        </label>
      }

      @if (error()) {
        <p class="error">{{ error() }}</p>
      }

      <app-button type="submit" variant="primary" [fullWidth]="true" [loading]="loading()">
        {{ ctaLabel }}
      </app-button>
    </form>
  `,
  styles: `
    .auth-form {
      display: flex;
      flex-direction: column;
      gap: var(--spacing-4);
      margin-top: var(--spacing-4);
    }
    .auth-form label {
      display: flex;
      flex-direction: column;
      gap: var(--spacing-1);
    }
    .auth-form label > span {
      font-size: var(--text-xs);
      font-weight: 600;
      color: var(--color-text-secondary);
    }
    .auth-form input[type='email'],
    .auth-form input[type='password'],
    .auth-form input[type='text'] {
      padding: var(--spacing-2) var(--spacing-3);
      min-height: 40px;
      border: 1px solid var(--color-border-default);
      border-radius: var(--radius-md);
      background: var(--color-bg-surface);
      color: var(--color-text-primary);
      font-size: var(--text-sm);
    }
    .auth-form input:focus {
      outline: none;
      border-color: var(--color-accent-productivity);
      box-shadow: var(--shadow-focus);
    }
    .auth-form input.ng-invalid.ng-touched {
      border-color: var(--color-accent-danger);
    }
    .remember-row {
      flex-direction: row !important;
      align-items: center;
      gap: var(--spacing-2);
      cursor: pointer;
      color: var(--color-text-secondary);
      font-size: var(--text-sm);
    }
    .remember-row input {
      width: 16px;
      height: 16px;
      accent-color: var(--color-accent-productivity);
    }
    .error {
      margin: 0;
      font-size: var(--text-sm);
      color: var(--color-accent-danger);
    }
  `,
})
export class AuthForm {
  private readonly fb = inject(FormBuilder);

  readonly mode = input.required<'login' | 'register' | 'recover'>();

  readonly submitForm = output<{ email: string; password: string; name?: string }>();
  readonly error = input<string | null>(null);
  readonly loading = input(false);

  protected form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: [''],
    name: [''],
  });

  constructor() {
    effect(() => {
      const passwordControl = this.form.get('password');
      if (!passwordControl) return;
      if (this.mode() === 'recover') {
        passwordControl.clearValidators();
      } else {
        passwordControl.setValidators([Validators.required, Validators.minLength(8)]);
      }
      passwordControl.updateValueAndValidity();
    });
  }

  protected get showName(): boolean {
    return this.mode() === 'register';
  }

  protected get showPassword(): boolean {
    return this.mode() !== 'recover';
  }

  protected passwordPlaceholder(): string {
    return this.mode() === 'register' ? 'Minimo 8 caracteres' : '••••••••';
  }

  protected get ctaLabel(): string {
    switch (this.mode()) {
      case 'login':
        return 'Entrar';
      case 'register':
        return 'Crear cuenta';
      case 'recover':
        return 'Enviar enlace';
    }
  }

  protected onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue();
    const payload: { email: string; password: string; name?: string } = {
      email: value.email,
      password: value.password,
    };
    if (this.mode() === 'register' && value.name) {
      payload.name = value.name;
    }
    this.submitForm.emit(payload);
  }
}
