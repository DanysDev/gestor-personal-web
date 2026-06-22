import { Component, input } from '@angular/core';
import { SectionKicker, SectionKickerVariant } from './section-kicker';

@Component({
  selector: 'app-panel',
  imports: [SectionKicker],
  template: `
    <article [class]="panelClasses()">
      @if (headerTitle() || headerKicker()) {
        <header class="panel__header">
          <div>
            @if (headerKicker()) {
              <app-section-kicker [variant]="headerKickerVariant()">{{ headerKicker() }}</app-section-kicker>
            }
            @if (headerTitle()) {
              <h2 class="panel__title">{{ headerTitle() }}</h2>
            }
          </div>
          <ng-content select="[headerAction]" />
        </header>
      }
      <div class="panel__body">
        <ng-content />
      </div>
    </article>
  `,
  styles: `
    .panel {
      background: var(--color-bg-surface);
      border: 1px solid var(--color-border-default);
      border-radius: var(--radius-md);
      box-shadow: var(--shadow-soft);
      overflow: hidden;
    }
    .panel--pad .panel__body {
      padding: var(--spacing-5);
    }
    .panel--pad .panel__header {
      padding: var(--spacing-5) var(--spacing-5) 0;
    }
    .panel__header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: var(--spacing-3);
      margin-bottom: var(--spacing-3);
    }
    .panel__title {
      margin: var(--spacing-1) 0 0;
      font-size: var(--text-lg);
      font-weight: 600;
      line-height: var(--line-tight);
    }
    .panel__body {
      min-width: 0;
    }
  `,
})
export class Panel {
  readonly padding = input(true);
  readonly headerTitle = input<string>();
  readonly headerKicker = input<string>();
  readonly headerKickerVariant = input<SectionKickerVariant>('neutral');

  protected panelClasses(): string {
    return `panel ${this.padding() ? 'panel--pad' : ''}`;
  }
}
