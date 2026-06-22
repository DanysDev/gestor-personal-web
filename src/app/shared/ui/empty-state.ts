import { Component, input } from '@angular/core';

@Component({
  selector: 'app-empty-state',
  template: `
    <div class="empty">
      @if (icon()) {
        <div class="empty__icon">{{ icon() }}</div>
      }
      <p class="empty__title">{{ title() }}</p>
      @if (description()) {
        <p class="empty__desc">{{ description() }}</p>
      }
      <div class="empty__action"><ng-content /></div>
    </div>
  `,
  styles: `
    .empty {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: var(--spacing-2);
      padding: var(--spacing-8) var(--spacing-4);
    }
    .empty__icon {
      font-size: 2rem;
      opacity: 0.5;
    }
    .empty__title {
      margin: 0;
      font-weight: 600;
      color: var(--color-text-primary);
    }
    .empty__desc {
      margin: 0;
      color: var(--color-text-secondary);
      max-width: 420px;
    }
    .empty__action {
      margin-top: var(--spacing-3);
    }
  `,
})
export class EmptyState {
  readonly title = input.required<string>();
  readonly description = input<string>();
  readonly icon = input<string>();
}
