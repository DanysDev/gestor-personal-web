import { Component, input } from '@angular/core';

export type BadgeVariant =
  | 'productivity'
  | 'goals'
  | 'habits'
  | 'finance'
  | 'ideas'
  | 'reviews'
  | 'neutral';

@Component({
  selector: 'app-badge',
  template: `<span [class]="'badge badge--' + variant()"><ng-content /></span>`,
  styles: `
    .badge {
      display: inline-flex;
      align-items: center;
      padding: var(--spacing-1) var(--spacing-2);
      border-radius: var(--radius-full);
      font-size: var(--text-xs);
      font-weight: 600;
      line-height: 1;
    }
    .badge--productivity {
      color: var(--color-accent-productivity);
      background: rgba(15, 118, 110, 0.1);
    }
    .badge--goals {
      color: var(--color-accent-goals);
      background: rgba(79, 70, 229, 0.1);
    }
    .badge--habits {
      color: var(--color-accent-habits-text);
      background: rgba(22, 163, 74, 0.1);
    }
    .badge--finance {
      color: var(--color-accent-finance-text);
      background: rgba(217, 119, 6, 0.1);
    }
    .badge--ideas {
      color: var(--color-accent-ideas);
      background: rgba(225, 29, 72, 0.1);
    }
    .badge--reviews {
      color: var(--color-accent-reviews);
      background: rgba(124, 58, 237, 0.1);
    }
    .badge--neutral {
      color: var(--color-text-secondary);
      background: var(--color-bg-surface-muted);
    }
  `,
})
export class Badge {
  readonly variant = input<BadgeVariant>('neutral');
}
