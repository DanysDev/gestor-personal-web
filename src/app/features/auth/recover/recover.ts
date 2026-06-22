import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthForm } from '../auth-form';
import { AuthShell } from '../auth-shell';
import { AuthBrand } from '../auth-brand';

@Component({
  selector: 'app-recover',
  imports: [AuthShell, AuthBrand, AuthForm, RouterLink],
  template: `

    <app-auth-shell>
      <app-auth-brand subtitle="Sistema diario" />
      <h1 class="auth-title">Recuperar acceso</h1>
      <p class="auth-subtitle">Te enviaremos un enlace a tu email.</p>

      @if (sent()) {
        <div class="success-box">
          <strong>Revisa tu correo</strong>
          <p>Si el email esta registrado, recibiras instrucciones para restablecer tu acceso.</p>
        </div>
      } @else {
        <app-auth-form mode="recover" [error]="error()" [loading]="loading()" (submitForm)="onSubmit($event)" />
      }

      <p class="auth-link">
        <a routerLink="/login">Volver a entrar</a>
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
    .success-box {
      margin-top: var(--spacing-4);
      padding: var(--spacing-4);
      background: var(--color-bg-success);
      border: 1px solid var(--color-accent-success);
      border-radius: var(--radius-md);
      color: var(--color-text-primary);
      text-align: center;
    }
    .success-box strong {
      display: block;
      margin-bottom: var(--spacing-1);
    }
    .success-box p {
      margin: 0;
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
export class Recover {
  protected error = signal<string | null>(null);
  protected sent = signal(false);
  protected loading = signal(false);

  protected onSubmit(payload: { email: string; password: string; name?: string }): void {
    this.error.set(null);
    this.loading.set(true);
    // TODO: conectar con endpoint de recuperacion cuando este disponible
    setTimeout(() => {
      this.sent.set(true);
      this.loading.set(false);
    }, 800);
  }
}
