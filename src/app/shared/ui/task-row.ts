import { Component, input, output } from '@angular/core';
import { Task, TaskStatus } from '../models/models';

@Component({
  selector: 'app-task-row',
  template: `
    <div class="task-row" [class.completed]="task().status === 'COMPLETADA'">
      <label class="task-row__main">
        <input
          type="checkbox"
          [checked]="task().status === 'COMPLETADA'"
          [disabled]="task().status === 'COMPLETADA'"
          (change)="complete.emit(task().id)"
        />
        <span class="task-row__body">
          <strong class="task-row__title">{{ task().title }}</strong>
          <small class="task-row__meta">{{ metaText() }}</small>
          @if (tags().length > 0) {
            <em class="task-row__tags">{{ tags().map(tag => '#' + tag).join(' ') }}</em>
          }
        </span>
      </label>

      <div class="task-row__right">
        <div class="task-row__badges">
          @if (statusLabel()) {
            <span class="status-badge" [class]="'status-badge--' + statusClass()">{{ statusLabel() }}</span>
          }
          @if (priorityLabel()) {
            <span class="priority-badge" [class]="'priority-badge--' + priorityClass()">{{ priorityLabel() }}</span>
          }
        </div>
        <div class="task-row__actions">
          <button type="button" class="action-btn action-btn--edit" (click)="edit.emit(task())">Editar</button>
          <button type="button" class="action-btn action-btn--delete" (click)="remove.emit(task())">Eliminar</button>
        </div>
      </div>
    </div>
  `,
  styles: `
    .task-row {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: var(--spacing-4);
      padding: var(--spacing-4) 0;
      border-bottom: 1px solid var(--color-border-default);
    }
    .task-row:last-child {
      border-bottom: none;
    }
    .task-row.completed .task-row__title {
      text-decoration: line-through;
      color: var(--color-text-muted);
    }
    .task-row__main {
      display: flex;
      align-items: flex-start;
      gap: var(--spacing-3);
      min-width: 0;
      cursor: pointer;
    }
    .task-row__main input {
      width: 18px;
      height: 18px;
      margin-top: 2px;
      accent-color: var(--color-accent-productivity);
      cursor: pointer;
      flex-shrink: 0;
    }
    .task-row__body {
      display: flex;
      flex-direction: column;
      gap: var(--spacing-1);
      min-width: 0;
    }
    .task-row__title {
      font-weight: 500;
      font-size: var(--text-sm);
      color: var(--color-text-primary);
      margin: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .task-row__meta {
      font-size: var(--text-xs);
      color: var(--color-text-secondary);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .task-row__tags {
      font-size: var(--text-xs);
      font-style: normal;
      color: var(--color-text-muted);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .task-row__right {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: var(--spacing-2);
      flex-shrink: 0;
    }
    .task-row__badges {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: var(--spacing-1);
    }
    .status-badge,
    .priority-badge {
      display: inline-flex;
      padding: var(--spacing-1) var(--spacing-2);
      border-radius: var(--radius-full);
      font-size: var(--text-xs);
      font-weight: 600;
      line-height: 1;
      white-space: nowrap;
    }
    .status-badge--pending { color: var(--color-text-secondary); background: var(--color-bg-surface-muted); }
    .status-badge--in-progress { color: var(--color-accent-productivity); background: rgba(15, 118, 110, 0.1); }
    .status-badge--completed { color: var(--color-accent-habits-text); background: rgba(22, 163, 74, 0.1); }
    .status-badge--postponed { color: var(--color-accent-finance-text); background: rgba(217, 119, 6, 0.1); }
    .priority-badge--high { color: var(--color-accent-ideas); background: rgba(225, 29, 72, 0.1); }
    .priority-badge--normal { color: var(--color-text-secondary); background: var(--color-bg-surface-muted); }
    .priority-badge--low { color: var(--color-text-muted); background: var(--color-bg-surface-muted); }
    .task-row__actions {
      display: flex;
      gap: var(--spacing-2);
      opacity: 0;
      transition: opacity 0.15s ease;
    }
    .task-row:hover .task-row__actions {
      opacity: 1;
    }
    .action-btn {
      padding: var(--spacing-1) var(--spacing-2);
      border: none;
      border-radius: var(--radius-md);
      background: transparent;
      font-size: var(--text-xs);
      font-weight: 600;
      cursor: pointer;
      transition: background-color 0.15s;
    }
    .action-btn--edit {
      color: var(--color-accent-productivity);
    }
    .action-btn--edit:hover {
      background: rgba(15, 118, 110, 0.08);
    }
    .action-btn--delete {
      color: var(--color-accent-danger);
    }
    .action-btn--delete:hover {
      background: rgba(220, 38, 38, 0.08);
    }
    @media (max-width: 640px) {
      .task-row__actions {
        opacity: 1;
      }
    }
  `,
})
export class TaskRow {
  readonly task = input.required<Task>();

  readonly complete = output<string>();
  readonly edit = output<Task>();
  readonly remove = output<Task>();

  protected tags(): string[] {
    return (this.task().taskTags ?? []).map((t) => t.tag.name);
  }

  protected metaText(): string {
    const task = this.task();
    const parts: string[] = [];
    if (task.area?.name) parts.push(task.area.name);
    if (task.dueDate) parts.push(this.formatDate(task.dueDate));
    if (task.status === 'COMPLETADA') parts.unshift('Completada');
    return parts.join(' · ') || 'Sin fecha';
  }

  protected statusLabel(): string | null {
    switch (this.task().status) {
      case 'PENDIENTE':
        return 'Pendiente';
      case 'EN_PROGRESO':
        return 'En progreso';
      case 'COMPLETADA':
        return 'Completada';
      case 'POSPUESTA':
        return 'Pospuesta';
      default:
        return null;
    }
  }

  protected statusClass(): string {
    switch (this.task().status) {
      case 'PENDIENTE':
        return 'pending';
      case 'EN_PROGRESO':
        return 'in-progress';
      case 'COMPLETADA':
        return 'completed';
      case 'POSPUESTA':
        return 'postponed';
      default:
        return '';
    }
  }

  protected priorityLabel(): string | null {
    switch (this.task().priority) {
      case 'ALTA':
        return 'Alta';
      case 'MEDIA':
        return 'Media';
      case 'BAJA':
        return 'Baja';
      default:
        return null;
    }
  }

  protected priorityClass(): string {
    switch (this.task().priority) {
      case 'ALTA':
        return 'high';
      case 'MEDIA':
        return 'normal';
      case 'BAJA':
        return 'low';
      default:
        return '';
    }
  }

  private formatDate(date: string): string {
    return new Date(date).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
  }
}
