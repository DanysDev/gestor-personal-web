import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-error-state',
  template: `
    <div class="error-state">
      <p class="error-state__title">{{ title() }}</p>
      <p class="error-state__desc">{{ description() }}</p>
      <button class="error-state__retry" type="button" (click)="retry.emit()">Reintentar</button>
    </div>
  `,
  styles: `
    .error-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: var(--spacing-2);
      padding: var(--spacing-8) var(--spacing-4);
    }
    .error-state__title {
      margin: 0;
      font-weight: 600;
      color: var(--color-text-primary);
    }
    .error-state__desc {
      margin: 0;
      color: var(--color-text-secondary);
      font-size: var(--text-sm);
      max-width: 320px;
    }
    .error-state__retry {
      margin-top: var(--spacing-3);
      padding: var(--spacing-2) var(--spacing-4);
      border: 1px solid var(--color-border-default);
      border-radius: var(--radius-md);
      background: transparent;
      color: var(--color-text-secondary);
      font-size: var(--text-sm);
      font-weight: 600;
      cursor: pointer;
      transition: all 0.15s;
    }
    .error-state__retry:hover {
      background: var(--color-bg-surface-muted);
      color: var(--color-text-primary);
    }
  `,
})
export class ErrorState {
  readonly title = input('Error al cargar');
  readonly description = input('No se pudo obtener los datos del servidor.');
  readonly retry = output<void>();
}
