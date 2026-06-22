import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-topbar',
  imports: [],
  template: `
    <header class="topbar">
      <div class="topbar__titles">
        @if (eyebrow()) {
          <p class="eyebrow">{{ eyebrow() }}</p>
        }
        <h1 class="topbar__title">{{ title() }}</h1>
      </div>
      @if (actionLabel()) {
        <button class="topbar__action" (click)="onAction.emit($event)">
          {{ actionLabel() }}
        </button>
      } @else {
        <ng-content select="[headerAction]" />
      }
    </header>
  `,
  styles: `
    .topbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--spacing-4);
      padding: 0 var(--spacing-4);
      margin-bottom: var(--spacing-6);
    }
    .eyebrow {
      margin: 0 0 var(--spacing-1);
      font-size: var(--text-xs);
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--color-text-secondary);
      font-weight: 600;
    }
    .topbar__title {
      margin: 0;
      font-size: var(--text-2xl);
      line-height: var(--line-tight);
      font-weight: 700;
    }
    .topbar__action {
      padding: var(--spacing-2) var(--spacing-4);
      min-height: 40px;
      border: 1px solid transparent;
      border-radius: var(--radius-md);
      background: var(--color-accent-productivity);
      color: var(--color-text-inverse);
      font-weight: 600;
      font-size: var(--text-sm);
      cursor: pointer;
      white-space: nowrap;
      transition: background-color 0.15s;
    }
    .topbar__action:hover {
      background: #0d6862;
    }
  `,
})
export class Topbar {
  readonly eyebrow = input<string>();
  readonly title = input.required<string>();
  readonly actionLabel = input<string>();
  readonly onAction = output<MouseEvent>();
}
