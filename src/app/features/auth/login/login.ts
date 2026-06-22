import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { AuthForm } from '../auth-form';
import { AuthShell } from '../auth-shell';
import { AuthBrand } from '../auth-brand';

@Component({
  selector: 'app-login',
  imports: [AuthShell, AuthBrand, AuthForm, RouterLink],
  template: `
    <app-auth-shell>
      <app-auth-brand subtitle="Sistema diario" />
      <h1 class="auth-title">Entrar</h1>
      <p class="auth-subtitle">Tus datos te pertenecen a ti.</p>

      <app-auth-form mode="login" [error]="error()" [loading]="loading()" (submitForm)="onSubmit($event)" />

      <p class="auth-link">
        ¿No tienes cuenta?
        <a routerLink="/register">Crear una</a>
      </p>
      <p class="auth-link">
        <a routerLink="/recover">¿Olvidaste tu acceso?</a>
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
export class Login {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected error = signal<string | null>(null);
  protected loading = signal(false);

  protected onSubmit(payload: { email: string; password: string; name?: string }): void {
    this.error.set(null);
    this.loading.set(true);
    this.auth.login(payload.email, payload.password).subscribe({
      next: () => this.router.navigate(['/dashboard']),
      error: () => {
        this.error.set('Credenciales invalidas');
        this.loading.set(false);
      },
    });
  }
}
