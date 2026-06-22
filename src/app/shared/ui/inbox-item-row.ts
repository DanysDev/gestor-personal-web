import { Component, input, output } from '@angular/core';
import { InboxItem, InboxItemType } from '../models/models';

@Component({
  selector: 'app-inbox-item-row',
  template: `
    <div class="inbox-item" [class.converted]="item().status === 'CONVERTIDO'">
      <div class="item-type" [class]="'item-type--' + typeClass()">{{ typeLabel() }}</div>
      <div class="item-body">
        <strong class="item-content">{{ item().content }}</strong>
        <small class="item-meta">{{ metaText() }}</small>
      </div>
      <div class="item-actions">
        @if (item().status === 'PENDIENTE') {
          <button type="button" class="action-btn action-btn--edit" (click)="edit.emit(item())">Editar</button>
          <button type="button" class="action-btn action-btn--convert" (click)="convert.emit(item())">Convertir</button>
          <button type="button" class="action-btn action-btn--archive" (click)="archive.emit(item().id)">Archivar</button>
        } @else if (item().status === 'CONVERTIDO') {
          <span class="converted-badge">Convertido a {{ convertedLabel() }}</span>
        }
      </div>
    </div>
  `,
  styles: `
    .inbox-item {
      display: flex;
      align-items: flex-start;
      gap: var(--spacing-4);
      padding: var(--spacing-4) 0;
      border-bottom: 1px solid var(--color-border-default);
    }
    .inbox-item:last-child {
      border-bottom: none;
    }
    .inbox-item.converted {
      opacity: 0.65;
    }
    .item-type {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: var(--spacing-1) var(--spacing-2);
      border-radius: var(--radius-full);
      font-size: var(--text-xs);
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.03em;
      flex-shrink: 0;
      min-width: 64px;
      text-align: center;
    }
    .item-type--task { color: var(--color-accent-productivity); background: rgba(15, 118, 110, 0.1); }
    .item-type--idea { color: var(--color-accent-ideas); background: rgba(225, 29, 72, 0.1); }
    .item-type--expense { color: var(--color-accent-finance-text); background: rgba(217, 119, 6, 0.1); }
    .item-type--note { color: var(--color-text-secondary); background: var(--color-bg-surface-muted); }
    .item-type--reminder { color: var(--color-accent-reviews); background: rgba(124, 58, 237, 0.1); }
    .item-body {
      display: flex;
      flex-direction: column;
      gap: var(--spacing-1);
      min-width: 0;
      flex: 1;
    }
    .item-content {
      font-weight: 500;
      font-size: var(--text-sm);
      color: var(--color-text-primary);
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .item-meta {
      font-size: var(--text-xs);
      color: var(--color-text-secondary);
    }
    .item-actions {
      display: flex;
      gap: var(--spacing-2);
      flex-shrink: 0;
      opacity: 0;
      transition: opacity 0.15s ease;
    }
    .inbox-item:hover .item-actions {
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
    .action-btn--edit { color: var(--color-accent-productivity); }
    .action-btn--edit:hover { background: rgba(15, 118, 110, 0.08); }
    .action-btn--convert { color: var(--color-accent-goals); }
    .action-btn--convert:hover { background: rgba(79, 70, 229, 0.08); }
    .action-btn--archive { color: var(--color-text-secondary); }
    .action-btn--archive:hover { background: var(--color-bg-surface-muted); }
    .converted-badge {
      font-size: var(--text-xs);
      font-weight: 600;
      color: var(--color-accent-habits-text);
    }
    @media (max-width: 640px) {
      .item-actions { opacity: 1; flex-wrap: wrap; }
    }
  `,
})
export class InboxItemRow {
  readonly item = input.required<InboxItem>();

  readonly edit = output<InboxItem>();
  readonly convert = output<InboxItem>();
  readonly archive = output<string>();

  protected typeLabel(): string {
    switch (this.item().suggestedType) {
      case 'TASK': return 'Tarea';
      case 'IDEA': return 'Idea';
      case 'EXPENSE': return 'Gasto';
      case 'NOTE': return 'Nota';
      case 'REMINDER': return 'Recordatorio';
      default: return 'Sin tipo';
    }
  }

  protected typeClass(): string {
    switch (this.item().suggestedType) {
      case 'TASK': return 'task';
      case 'IDEA': return 'idea';
      case 'EXPENSE': return 'expense';
      case 'NOTE': return 'note';
      case 'REMINDER': return 'reminder';
      default: return 'note';
    }
  }

  protected metaText(): string {
    const parts: string[] = [];
    parts.push(this.formatDate(this.item().createdAt));
    if (this.item().status === 'CONVERTIDO') parts.unshift('Convertido');
    if (this.item().status === 'ARCHIVADO') parts.unshift('Archivado');
    return parts.join(' · ');
  }

  protected convertedLabel(): string {
    const type = this.item().convertedEntityType;
    if (!type) return 'tarea';
    return type.toLowerCase();
  }

  private formatDate(date: string): string {
    const d = new Date(date);
    const now = new Date();
    const diffDays = Math.floor((now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays === 0) return 'Hoy';
    if (diffDays === 1) return 'Ayer';
    if (diffDays < 7) return `Hace ${diffDays} dias`;
    return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
  }
}
