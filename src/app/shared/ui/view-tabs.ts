import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-view-tabs',
  template: `
    <div class="view-tabs" role="tablist">
      @for (tab of tabs(); track tab) {
        <button
          type="button"
          role="tab"
          [attr.aria-selected]="tab === active()"
          [class.active]="tab === active()"
          (click)="select.emit(tab)"
        >
          {{ tab }}
        </button>
      }
    </div>
  `,
  styles: `
    .view-tabs {
      display: inline-flex;
      gap: var(--spacing-1);
      padding: var(--spacing-1);
      background: var(--color-bg-surface-muted);
      border-radius: var(--radius-md);
    }
    .view-tabs button {
      padding: var(--spacing-2) var(--spacing-3);
      border: none;
      border-radius: var(--radius-sm);
      background: transparent;
      color: var(--color-text-secondary);
      font-size: var(--text-sm);
      font-weight: 500;
      cursor: pointer;
      transition: background-color 0.15s, color 0.15s;
    }
    .view-tabs button:hover {
      color: var(--color-text-primary);
    }
    .view-tabs button.active {
      background: var(--color-bg-surface);
      color: var(--color-text-primary);
      box-shadow: var(--shadow-soft);
    }
  `,
})
export class ViewTabs {
  readonly tabs = input<string[]>([]);
  readonly active = input<string>('');
  readonly select = output<string>();
}
