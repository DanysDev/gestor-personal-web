import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-filter-chip',
  template: `
    <button
      type="button"
      [class.active]="active()"
      (click)="toggle.emit(!active())"
    >
      <ng-content />
    </button>
  `,
  styles: `
    button {
      padding: var(--spacing-1) var(--spacing-3);
      border: 1px solid var(--color-border-default);
      border-radius: var(--radius-full);
      background: var(--color-bg-surface);
      color: var(--color-text-secondary);
      font-size: var(--text-xs);
      font-weight: 500;
      cursor: pointer;
      white-space: nowrap;
      transition: background-color 0.15s, border-color 0.15s, color 0.15s;
    }
    button:hover {
      border-color: var(--color-accent-productivity);
      color: var(--color-text-primary);
    }
    button.active {
      background: var(--color-accent-productivity);
      border-color: var(--color-accent-productivity);
      color: var(--color-text-inverse);
    }
  `,
})
export class FilterChip {
  readonly active = input(false);
  readonly toggle = output<boolean>();
}
