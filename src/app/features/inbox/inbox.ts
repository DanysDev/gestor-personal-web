import { Component, computed, inject, signal, ElementRef, viewChild } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Button } from '../../shared/ui/button';
import { Panel } from '../../shared/ui/panel';
import { EmptyState } from '../../shared/ui/empty-state';
import { MiniStats } from '../../shared/ui/mini-stats';
import { DrawerSheet } from '../../shared/ui/drawer-sheet';
import { ConfirmDialog } from '../../shared/ui/confirm-dialog';
import { InboxItemRow } from '../../shared/ui/inbox-item-row';
import { Topbar } from '../../shared/ui/topbar';
import { Skeleton } from '../../shared/ui/skeleton';
import { ErrorState } from '../../shared/ui/error-state';
import { InboxItem, InboxItemType, Task, TaskPriority } from '../../shared/models/models';

const TYPE_OPTIONS: { value: InboxItemType; label: string }[] = [
  { value: 'TASK', label: 'Tarea' },
  { value: 'IDEA', label: 'Idea' },
  { value: 'EXPENSE', label: 'Gasto' },
  { value: 'NOTE', label: 'Nota' },
];

@Component({
  selector: 'app-inbox',
  imports: [
    ReactiveFormsModule,
    Topbar,
    Panel,
    EmptyState,
    MiniStats,
    DrawerSheet,
    ConfirmDialog,
    InboxItemRow,
    Button,
    Skeleton,
    ErrorState,
  ],
  templateUrl: './inbox.html',
  styleUrls: ['./inbox.scss'],
})
export class Inbox {
  private readonly http = inject(HttpClient);
  private readonly fb = inject(FormBuilder);

  protected items = signal<InboxItem[]>([]);
  protected loading = signal(false);
  protected loadError = signal(false);
  protected capturing = signal(false);

  protected convertDrawerOpen = signal(false);
  protected convertingItem = signal<InboxItem | null>(null);
  protected converting = signal(false);

  protected confirmOpen = signal(false);
  protected itemToDelete = signal<InboxItem | null>(null);
  protected deleting = signal(false);

  protected editDrawerOpen = signal(false);
  protected editingItem = signal<InboxItem | null>(null);
  protected saving = signal(false);

  protected readonly typeOptions = TYPE_OPTIONS;
  protected selectedType = signal<InboxItemType>('TASK');

  protected captureForm = this.fb.nonNullable.group({
    content: ['', [Validators.required, Validators.maxLength(2000)]],
  });

  private readonly captureTextarea = viewChild<ElementRef<HTMLTextAreaElement>>('captureInput');

  protected focusCapture(): void {
    this.captureTextarea()?.nativeElement.focus();
  }

  protected convertForm = this.fb.nonNullable.group({
    title: ['', [Validators.maxLength(200)]],
    description: [''],
    dueDate: [''],
    priority: ['MEDIA' as TaskPriority],
    tags: [''],
  });

  protected editForm = this.fb.nonNullable.group({
    content: ['', [Validators.required, Validators.maxLength(2000)]],
    suggestedType: ['TASK' as InboxItemType],
  });

  protected pendingItems = computed(() =>
    this.items().filter((i) => i.status === 'PENDIENTE'),
  );

  protected convertedItems = computed(() =>
    this.items().filter((i) => i.status === 'CONVERTIDO'),
  );

  protected stats = computed(() => {
    const list = this.items();
    return [
      { value: list.filter((i) => i.status === 'PENDIENTE').length, label: 'sin clasificar' },
      { value: list.filter((i) => i.status === 'CONVERTIDO').length, label: 'convertidos' },
      { value: list.filter((i) => i.suggestedType === 'EXPENSE' && i.status === 'PENDIENTE').length, label: 'gastos pendientes' },
    ];
  });

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.loadError.set(false);
    this.http.get<InboxItem[]>('/api/inbox').subscribe({
      next: (items) => {
        this.items.set(items);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.loadError.set(true);
      },
    });
  }

  protected selectType(type: InboxItemType): void {
    this.selectedType.set(type);
  }

  protected capture(): void {
    if (this.captureForm.invalid) {
      this.captureForm.markAllAsTouched();
      return;
    }
    this.capturing.set(true);
    const content = this.captureForm.getRawValue().content;
    this.http
      .post<InboxItem>('/api/inbox', {
        content,
        suggestedType: this.selectedType(),
      })
      .subscribe({
        next: (item) => {
          this.items.update((list) => [item, ...list]);
          this.captureForm.reset({ content: '' });
          this.capturing.set(false);
        },
        error: () => this.capturing.set(false),
      });
  }

  protected openEditDrawer(item: InboxItem): void {
    this.editingItem.set(item);
    this.editForm.patchValue({
      content: item.content,
      suggestedType: item.suggestedType ?? 'TASK',
    });
    this.editDrawerOpen.set(true);
  }

  protected closeEditDrawer(): void {
    this.editDrawerOpen.set(false);
    this.editingItem.set(null);
    this.saving.set(false);
  }

  protected saveEdit(): void {
    if (this.editForm.invalid) {
      this.editForm.markAllAsTouched();
      return;
    }
    const editing = this.editingItem();
    if (!editing) return;
    this.saving.set(true);
    const value = this.editForm.getRawValue();
    this.http
      .patch<InboxItem>(`/api/inbox/${editing.id}`, {
        content: value.content,
        suggestedType: value.suggestedType,
      })
      .subscribe({
        next: (updated) => {
          this.items.update((list) => list.map((i) => (i.id === updated.id ? updated : i)));
          this.closeEditDrawer();
        },
        error: () => this.saving.set(false),
      });
  }

  protected openConvertDrawer(item: InboxItem): void {
    this.convertingItem.set(item);
    this.convertForm.patchValue({
      title: item.content,
      description: '',
      dueDate: '',
      priority: 'MEDIA',
      tags: '',
    });
    this.convertDrawerOpen.set(true);
  }

  protected closeConvertDrawer(): void {
    this.convertDrawerOpen.set(false);
    this.convertingItem.set(null);
    this.converting.set(false);
  }

  protected convertToTask(): void {
    if (this.convertForm.invalid) {
      this.convertForm.markAllAsTouched();
      return;
    }
    const item = this.convertingItem();
    if (!item) return;
    this.converting.set(true);
    const value = this.convertForm.getRawValue();
    this.http
      .post<Task>(`/api/inbox/${item.id}/convert-task`, {
        title: value.title || undefined,
        description: value.description || undefined,
        priority: value.priority,
        dueDate: value.dueDate || undefined,
        tags: value.tags,
      })
      .subscribe({
        next: () => {
          this.load();
          this.closeConvertDrawer();
        },
        error: () => this.converting.set(false),
      });
  }

  protected archive(itemId: string): void {
    this.http.post<InboxItem>(`/api/inbox/${itemId}/archive`, {}).subscribe({
      next: (updated) => {
        this.items.update((list) => list.map((i) => (i.id === updated.id ? updated : i)));
      },
    });
  }

  protected askRemove(item: InboxItem): void {
    this.itemToDelete.set(item);
    this.confirmOpen.set(true);
  }

  protected cancelRemove(): void {
    this.itemToDelete.set(null);
    this.confirmOpen.set(false);
    this.deleting.set(false);
  }

  protected confirmRemove(): void {
    const item = this.itemToDelete();
    if (!item) return;
    this.deleting.set(true);
    this.http.delete(`/api/inbox/${item.id}`).subscribe({
      next: () => {
        this.items.update((list) => list.filter((i) => i.id !== item.id));
        this.deleting.set(false);
        this.itemToDelete.set(null);
        this.confirmOpen.set(false);
      },
      error: () => this.deleting.set(false),
    });
  }

  protected readonly convertMessage = computed(() => {
    const item = this.itemToDelete();
    return item
      ? `Vas a eliminar "${item.content}". Esta accion no se puede deshacer.`
      : 'Esta accion no se puede deshacer.';
  });
}

