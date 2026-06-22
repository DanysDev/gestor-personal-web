import { Component, input } from '@angular/core';

export type SectionKickerVariant =
  | 'productivity'
  | 'goals'
  | 'habits'
  | 'finance'
  | 'ideas'
  | 'reviews'
  | 'neutral';

@Component({
  selector: 'app-section-kicker',
  template: `<span [class]="'section-kicker section-kicker--' + variant()"><ng-content /></span>`,
  styles: `
    .section-kicker {
      display: inline-flex;
      font-size: var(--text-xs);
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      line-height: 1;
    }
    .section-kicker--productivity { color: var(--color-accent-productivity); }
    .section-kicker--goals { color: var(--color-accent-goals); }
    .section-kicker--habits { color: var(--color-accent-habits-text); }
    .section-kicker--finance { color: var(--color-accent-finance-text); }
    .section-kicker--ideas { color: var(--color-accent-ideas); }
    .section-kicker--reviews { color: var(--color-accent-reviews); }
    .section-kicker--neutral { color: var(--color-text-secondary); }
  `,
})
export class SectionKicker {
  readonly variant = input<SectionKickerVariant>('neutral');
}
