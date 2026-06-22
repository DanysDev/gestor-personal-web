import { Component } from '@angular/core';

@Component({
  selector: 'app-auth-shell',
  template: `
    <main class="auth-shell single">
      <section class="auth-panel">
        <ng-content />
      </section>
    </main>
  `,
  styles: `
    .auth-shell {
      min-height: 100vh;
      display: grid;
      place-items: center;
      background: var(--color-bg-app);
      padding: var(--spacing-4);
    }
    .auth-panel {
      width: 100%;
      max-width: 420px;
      padding: var(--spacing-8) var(--spacing-6);
      background: var(--color-bg-surface);
      border: 1px solid var(--color-border-default);
      border-radius: var(--radius-lg);
      box-shadow: var(--shadow-soft);
    }
  `,
})
export class AuthShell {}
