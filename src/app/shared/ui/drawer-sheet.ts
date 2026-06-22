import { Component, input, output } from '@angular/core';
import { CdkTrapFocus } from '@angular/cdk/a11y';

@Component({
  selector: 'app-drawer-sheet',
  imports: [CdkTrapFocus],
  template: `
    @if (isOpen()) {
      <div class="drawer-backdrop" (click)="close.emit()" aria-hidden="true">
        <div
          class="drawer"
          role="dialog"
          aria-modal="true"
          [attr.aria-labelledby]="drawerId + '-title'"
          cdkTrapFocus
          [cdkTrapFocusAutoCapture]="true"
          (keydown.escape)="close.emit()"
          (click)="$event.stopPropagation()"
        >
          <header class="drawer__header">
            <div>
              @if (kicker()) {
                <p class="drawer__kicker">{{ kicker() }}</p>
              }
              <h2 class="drawer__title" [id]="drawerId + '-title'">{{ title() }}</h2>
              @if (description()) {
                <p class="drawer__desc">{{ description() }}</p>
              }
            </div>
            <button type="button" class="drawer__close" (click)="close.emit()" aria-label="Cerrar">✕</button>
          </header>

          <div class="drawer__body">
            <ng-content />
          </div>

          @if (showFooter()) {
            <footer class="drawer__footer">
              <ng-content select="[footer]" />
            </footer>
          }
        </div>
      </div>
    }
  `,
  styles: `
    .drawer-backdrop {
      position: fixed;
      inset: 0;
      z-index: 100;
      display: flex;
      justify-content: flex-end;
      background: rgba(31, 41, 51, 0.35);
      animation: fadeIn 0.2s ease;
    }
    .drawer {
      width: min(560px, 100%);
      height: 100%;
      background: var(--color-bg-surface);
      border-left: 1px solid var(--color-border-default);
      display: flex;
      flex-direction: column;
      box-shadow: -4px 0 24px rgba(31, 41, 51, 0.12);
      animation: slideIn 0.25s ease;
    }
    @keyframes fadeIn {
      from { opacity: 0; }
      to { opacity: 1; }
    }
    @keyframes slideIn {
      from { transform: translateX(100%); }
      to { transform: translateX(0); }
    }
    .drawer__header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: var(--spacing-4);
      padding: var(--spacing-6);
      border-bottom: 1px solid var(--color-border-default);
    }
    .drawer__kicker {
      margin: 0 0 var(--spacing-1);
      font-size: var(--text-xs);
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--color-accent-productivity);
    }
    .drawer__title {
      margin: 0;
      font-size: var(--text-xl);
      font-weight: 700;
      line-height: var(--line-tight);
    }
    .drawer__desc {
      margin: var(--spacing-1) 0 0;
      color: var(--color-text-secondary);
      font-size: var(--text-sm);
    }
    .drawer__close {
      width: 36px;
      height: 36px;
      display: grid;
      place-items: center;
      border: 1px solid var(--color-border-default);
      border-radius: var(--radius-md);
      background: var(--color-bg-surface);
      color: var(--color-text-secondary);
      cursor: pointer;
      font-size: var(--text-sm);
    }
    .drawer__close:hover {
      background: var(--color-bg-surface-muted);
      color: var(--color-text-primary);
    }
    .drawer__body {
      flex: 1;
      overflow-y: auto;
      padding: var(--spacing-6);
    }
    .drawer__footer {
      display: flex;
      justify-content: flex-end;
      gap: var(--spacing-3);
      padding: var(--spacing-4) var(--spacing-6);
      border-top: 1px solid var(--color-border-default);
      background: var(--color-bg-app);
    }
    @media (max-width: 640px) {
      .drawer {
        width: 100%;
      }
    }
  `,
})
export class DrawerSheet {
  private static counter = 0;
  readonly drawerId = `drawer-${++DrawerSheet.counter}`;

  readonly isOpen = input.required<boolean>();
  readonly title = input.required<string>();
  readonly kicker = input<string>();
  readonly description = input<string>();
  readonly showFooter = input(true);

  readonly close = output<void>();
}
