import { Component, input } from '@angular/core';

@Component({
  selector: 'app-skeleton',
  standalone: true,
  template: `
    <div
      class="skeleton"
      [class.skeleton--text]="variant() === 'text'"
      [class.skeleton--circle]="variant() === 'circle'"
      [style.width]="width()"
      [style.height]="height()"
    ></div>
  `,
  styles: `
    .skeleton {
      background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
      background-size: 200% 100%;
      animation: shimmer 1.4s infinite;
      border-radius: 6px;
      display: block;
    }
    .skeleton--text { border-radius: 4px; }
    .skeleton--circle { border-radius: 50%; }

    @keyframes shimmer {
      0%   { background-position: 200% 0; }
      100% { background-position: -200% 0; }
    }
  `,
})
export class Skeleton {
  readonly variant = input<'rect' | 'text' | 'circle'>('rect');
  readonly width = input<string>('100%');
  readonly height = input<string>('1rem');
}
