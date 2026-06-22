import { Component, input, output } from '@angular/core';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md';

@Component({
  selector: 'app-button',
  template: `
    <button
      [type]="type()"
      [disabled]="disabled() || loading()"
      [class]="classes()"
      (click)="onClick.emit($event)"
    >
      @if (loading()) {
        <span class="spinner" aria-hidden="true"></span>
        <span class="sr-only">Cargando...</span>
      } @else {
        <ng-content />
      }
    </button>
  `,
  styles: `
    :host {
      display: inline-flex;
    }
    button {
      position: relative;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: var(--spacing-2);
      border-radius: var(--radius-md);
      font-weight: 600;
      cursor: pointer;
      border: 1px solid transparent;
      transition: background-color 0.15s, border-color 0.15s, color 0.15s, opacity 0.15s;
    }
    button:disabled {
      opacity: 0.7;
      cursor: not-allowed;
    }

    /* Sizes */
    .btn-md {
      padding: var(--spacing-2) var(--spacing-4);
      font-size: var(--text-sm);
      min-height: 40px;
    }
    .btn-sm {
      padding: var(--spacing-1) var(--spacing-3);
      font-size: var(--text-xs);
      min-height: 32px;
    }

    /* Variants */
    .btn-primary {
      background: var(--color-accent-productivity);
      color: var(--color-text-inverse);
    }
    .btn-primary:hover:not(:disabled) {
      background: #0d6862;
    }

    .btn-secondary {
      background: var(--color-bg-surface);
      color: var(--color-text-primary);
      border-color: var(--color-border-default);
    }
    .btn-secondary:hover:not(:disabled) {
      background: var(--color-bg-surface-muted);
    }

    .btn-ghost {
      background: transparent;
      color: var(--color-text-secondary);
    }
    .btn-ghost:hover:not(:disabled) {
      background: var(--color-bg-surface-muted);
      color: var(--color-text-primary);
    }

    .btn-full {
      width: 100%;
    }

    .btn-danger {
      background: var(--color-accent-danger);
      color: var(--color-text-inverse);
    }
    .btn-danger:hover:not(:disabled) {
      background: #b91c1c;
    }

    .spinner {
      width: 16px;
      height: 16px;
      border: 2px solid currentColor;
      border-right-color: transparent;
      border-radius: 50%;
      animation: spin 0.75s linear infinite;
    }
    .btn-md .spinner {
      width: 18px;
      height: 18px;
    }
    @keyframes spin {
      to { transform: rotate(360deg); }
    }
    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
      white-space: nowrap;
      border: 0;
    }
  `,
})
export class Button {
  readonly variant = input<ButtonVariant>('primary');
  readonly size = input<ButtonSize>('md');
  readonly type = input<'button' | 'submit'>('button');
  readonly fullWidth = input(false);
  readonly disabled = input(false);
  readonly loading = input(false);

  readonly onClick = output<MouseEvent>();

  protected classes(): string {
    return `btn-${this.variant()} btn-${this.size()} ${this.fullWidth() ? 'btn-full' : ''}`;
  }
}
