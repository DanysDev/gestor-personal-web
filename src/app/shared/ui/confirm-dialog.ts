import { Component, input, output } from '@angular/core';
import { CdkTrapFocus } from '@angular/cdk/a11y';
import { Button } from './button';

@Component({
  selector: 'app-confirm-dialog',
  imports: [Button, CdkTrapFocus],
  template: `
    @if (isOpen()) {
      <div class="confirm-backdrop" (click)="cancel.emit()" aria-hidden="true">
        <div
          class="confirm-dialog"
          role="alertdialog"
          aria-modal="true"
          [attr.aria-labelledby]="dialogId + '-title'"
          [attr.aria-describedby]="dialogId + '-msg'"
          cdkTrapFocus
          [cdkTrapFocusAutoCapture]="true"
          (keydown.escape)="cancel.emit()"
          (click)="$event.stopPropagation()"
        >
          <div class="confirm-body">
            <h2 class="confirm-title" [id]="dialogId + '-title'">{{ title() }}</h2>
            <p class="confirm-message" [id]="dialogId + '-msg'">{{ message() }}</p>
          </div>
          <footer class="confirm-footer">
      <app-button variant="ghost" (onClick)="cancel.emit()">{{ cancelLabel() }}</app-button>
      <app-button variant="danger" [loading]="confirmLoading()" (onClick)="confirm.emit()">{{ confirmLabel() }}</app-button>
          </footer>
        </div>
      </div>
    }
  `,
  styles: `
    .confirm-backdrop {
      position: fixed;
      inset: 0;
      z-index: 200;
      display: grid;
      place-items: center;
      background: rgba(31, 41, 51, 0.45);
      animation: fadeIn 0.2s ease;
      padding: var(--spacing-4);
    }
    .confirm-dialog {
      width: 100%;
      max-width: 400px;
      background: var(--color-bg-surface);
      border: 1px solid var(--color-border-default);
      border-radius: var(--radius-lg);
      box-shadow: 0 8px 32px rgba(31, 41, 51, 0.16);
      animation: scaleIn 0.2s ease;
    }
    .confirm-body {
      padding: var(--spacing-6);
    }
    .confirm-title {
      margin: 0 0 var(--spacing-2);
      font-size: var(--text-lg);
      font-weight: 700;
      line-height: var(--line-tight);
    }
    .confirm-message {
      margin: 0;
      color: var(--color-text-secondary);
      font-size: var(--text-sm);
    }
    .confirm-footer {
      display: flex;
      justify-content: flex-end;
      gap: var(--spacing-3);
      padding: var(--spacing-4) var(--spacing-6);
      border-top: 1px solid var(--color-border-default);
      background: var(--color-bg-app);
      border-radius: 0 0 var(--radius-lg) var(--radius-lg);
    }
    @keyframes fadeIn {
      from { opacity: 0; }
      to { opacity: 1; }
    }
    @keyframes scaleIn {
      from { opacity: 0; transform: scale(0.96); }
      to { opacity: 1; transform: scale(1); }
    }
  `,
})
export class ConfirmDialog {
  private static counter = 0;
  readonly dialogId = `confirm-dialog-${++ConfirmDialog.counter}`;

  readonly isOpen = input.required<boolean>();
  readonly title = input<string>('¿Estas seguro?');
  readonly message = input<string>('Esta accion no se puede deshacer.');
  readonly confirmLabel = input<string>('Confirmar');
  readonly cancelLabel = input<string>('Cancelar');
  readonly confirmLoading = input(false);

  readonly confirm = output<void>();
  readonly cancel = output<void>();
}
