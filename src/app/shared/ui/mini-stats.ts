import { Component, input } from '@angular/core';

@Component({
  selector: 'app-mini-stats',
  template: `
    <div class="mini-stats">
      @for (stat of stats(); track stat.label) {
        <span><strong>{{ stat.value }}</strong> {{ stat.label }}</span>
      }
    </div>
  `,
  styles: `
    .mini-stats {
      display: flex;
      flex-wrap: wrap;
      gap: var(--spacing-3) var(--spacing-4);
    }
    .mini-stats span {
      display: inline-flex;
      align-items: baseline;
      gap: var(--spacing-1);
      font-size: var(--text-sm);
      color: var(--color-text-secondary);
      white-space: nowrap;
    }
    .mini-stats strong {
      font-size: var(--text-lg);
      font-weight: 700;
      color: var(--color-text-primary);
      font-variant-numeric: tabular-nums;
    }
  `,
})
export class MiniStats {
  readonly stats = input<{ value: string | number; label: string }[]>([]);
}
