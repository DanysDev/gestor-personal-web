import { Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-progress',
  template: `
    <div class="progress" role="progressbar" [attr.aria-valuenow]="percent()" aria-valuemin="0" aria-valuemax="100">
      <div class="progress__bar" [style.width.%]="percent()" [class]="'progress__bar--' + variant()"></div>
    </div>
  `,
  styles: `
    .progress {
      width: 100%;
      height: 8px;
      background: var(--color-bg-surface-muted);
      border-radius: var(--radius-full);
      overflow: hidden;
    }
    .progress__bar {
      height: 100%;
      border-radius: var(--radius-full);
      transition: width 0.3s ease;
    }
    .progress__bar--productivity { background: var(--color-accent-productivity); }
    .progress__bar--goals { background: var(--color-accent-goals); }
    .progress__bar--habits { background: var(--color-accent-habits); }
    .progress__bar--finance { background: var(--color-accent-finance); }
  `,
})
export class Progress {
  readonly value = input(0);
  readonly max = input(100);
  readonly variant = input<'productivity' | 'goals' | 'habits' | 'finance'>('productivity');

  protected percent = computed(() => {
    const v = this.value();
    const m = this.max();
    if (m <= 0) return 0;
    return Math.min(100, Math.max(0, (v / m) * 100));
  });
}
