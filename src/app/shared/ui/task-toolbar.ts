import { Component, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ViewTabs } from './view-tabs';

export interface TaskFilters {
  view: string;
  tag: string;
}

@Component({
  selector: 'app-task-toolbar',
  imports: [FormsModule, ViewTabs],
  template: `
    <section class="task-toolbar">
      <app-view-tabs
        [tabs]="views()"
        [active]="filters().view"
        (select)="update('view', $event)"
      />

      <label class="tag-search">
        <span>Buscar por etiqueta</span>
        <input
          type="search"
          [ngModel]="filters().tag"
          (ngModelChange)="update('tag', $event)"
          placeholder="frontend, bug, reunion, backend..."
        />
      </label>
    </section>
  `,
  styles: `
    .task-toolbar {
      display: flex;
      flex-direction: column;
      gap: var(--spacing-3);
      margin-bottom: var(--spacing-6);
    }
    .tag-search {
      display: flex;
      flex-direction: column;
      gap: var(--spacing-1);
    }
    .tag-search span {
      font-size: var(--text-xs);
      font-weight: 600;
      color: var(--color-text-secondary);
    }
    .tag-search input {
      padding: var(--spacing-2) var(--spacing-3);
      min-height: 40px;
      border: 1px solid var(--color-border-default);
      border-radius: var(--radius-md);
      background: var(--color-bg-surface);
      color: var(--color-text-primary);
      font-size: var(--text-sm);
    }
    .tag-search input:focus {
      outline: none;
      border-color: var(--color-accent-productivity);
      box-shadow: var(--shadow-focus);
    }
  `,
})
export class TaskToolbar {
  readonly filters = input.required<TaskFilters>();
  readonly views = input<string[]>(['Hoy', 'Proximas', 'Pendientes', 'Completadas']);

  readonly change = output<Partial<TaskFilters>>();

  protected update<K extends keyof TaskFilters>(key: K, value: TaskFilters[K]): void {
    this.change.emit({ [key]: value } as Partial<TaskFilters>);
  }
}
