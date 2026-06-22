import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { AuthForm } from '../auth-form';
import { AuthShell } from '../auth-shell';
import { AuthBrand } from '../auth-brand';

@Component({
  selector: 'app-register',
  imports: [AuthShell, AuthBrand, AuthForm, RouterLink],
  template: `
    <app-auth-shell>
      <app-auth-brand subtitle="Sistema diario" />
      <h1 class="auth-title">Crear cuenta</h1>
      <p class="auth-subtitle">Empieza a organizar tu vida en un solo lugar.</p>

      <app-auth-form mode="register" [error]="error()" [loading]="loading()" (submitForm)="onSubmit($event)" />

      <p class="auth-link">
        ¿Ya tienes cuenta?
        <a routerLink="/login">Entrar</a>
      </p>
    </app-auth-shell>
  `,
  styles: `
    .auth-title {
      margin: var(--spacing-3) 0 0;
      font-size: var(--text-2xl);
      font-weight: 700;
    }
    .auth-subtitle {
      margin: var(--spacing-1) 0 0;
      color: var(--color-text-secondary);
      font-size: var(--text-sm);
    }
    .auth-link {
      margin: var(--spacing-2) 0 0;
      font-size: var(--text-sm);
      color: var(--color-text-secondary);
      text-align: center;
    }
    .auth-link a {
      color: var(--color-accent-productivity);
      text-decoration: none;
      font-weight: 600;
    }
    .auth-link a:hover {
      text-decoration: underline;
    }
  `,
})
export class Register {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected error = signal<string | null>(null);
  protected loading = signal(false);

  protected onSubmit(payload: { email: string; password: string; name?: string }): void {
    this.error.set(null);
    this.loading.set(true);
    this.auth.register(payload.email, payload.password, payload.name).subscribe({
      next: () => this.router.navigate(['/dashboard']),
      error: () => {
        this.error.set('Ese email ya esta registrado');
        this.loading.set(false);
      },
    });
  }
}
