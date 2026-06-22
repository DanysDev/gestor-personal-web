import { Component, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Button } from '../../shared/ui/button';
import { Panel } from '../../shared/ui/panel';
import { EmptyState } from '../../shared/ui/empty-state';
import { MiniStats } from '../../shared/ui/mini-stats';
import { DrawerSheet } from '../../shared/ui/drawer-sheet';
import { ConfirmDialog } from '../../shared/ui/confirm-dialog';
import { TaskToolbar, TaskFilters } from '../../shared/ui/task-toolbar';
import { TaskRow } from '../../shared/ui/task-row';
import { Topbar } from '../../shared/ui/topbar';
import { Skeleton } from '../../shared/ui/skeleton';
import { ErrorState } from '../../shared/ui/error-state';
import { Task, TaskPriority, TaskStatus } from '../../shared/models/models';

@Component({
  selector: 'app-tasks',
  imports: [
    ReactiveFormsModule,
    Topbar,
    Panel,
    EmptyState,
    MiniStats,
    DrawerSheet,
    ConfirmDialog,
    TaskToolbar,
    TaskRow,
    Button,
    Skeleton,
    ErrorState,
  ],
  templateUrl: './tasks.html',
  styleUrls: ['./tasks.scss'],
})
export class Tasks {
  private readonly http = inject(HttpClient);
  private readonly fb = inject(FormBuilder);

  protected tasks = signal<Task[]>([]);
  protected loading = signal(false);
  protected loadError = signal(false);
  protected drawerOpen = signal(false);
  protected editingTask = signal<Task | null>(null);
  protected confirmOpen = signal(false);
  protected taskToDelete = signal<Task | null>(null);
  protected saving = signal(false);
  protected deleting = signal(false);

  protected filters = signal<TaskFilters>({
    view: 'Hoy',
    tag: '',
  });

  protected taskForm = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.maxLength(200)]],
    description: [''],
    dueDate: [''],
    priority: ['MEDIA' as TaskPriority],
    tags: [''],
  });

  protected drawerTitle = computed(() => (this.editingTask() ? 'Editar accion' : 'Crear accion'));
  protected drawerKicker = computed(() => (this.editingTask() ? 'Editar tarea' : 'Nueva tarea'));
  protected confirmMessage = computed(() => {
    const task = this.taskToDelete();
    return task
      ? `Vas a eliminar "${task.title}". Esta accion no se puede deshacer.`
      : 'Esta accion no se puede deshacer.';
  });

  protected filtered = computed(() => {
    let list = this.tasks();
    const f = this.filters();

    if (f.tag) {
      const needle = f.tag.toLowerCase();
      list = list.filter((t) =>
        (t.taskTags ?? []).some((tt) => tt.tag.name.toLowerCase().includes(needle)),
      );
    }

    switch (f.view) {
      case 'Hoy':
        list = list.filter((t) => !t.completedAt && this.isTodayOrOverdue(t.dueDate));
        break;
      case 'Proximas':
        list = list.filter((t) => !t.completedAt && t.dueDate && !this.isToday(t.dueDate));
        break;
      case 'Pendientes':
        list = list.filter((t) => t.status !== 'COMPLETADA');
        break;
      case 'Completadas':
        list = list.filter((t) => t.status === 'COMPLETADA');
        break;
    }

    return list;
  });

  protected stats = computed(() => {
    const list = this.tasks();
    return [
      { value: list.filter((t) => t.status === 'COMPLETADA').length, label: 'completadas' },
      { value: list.filter((t) => t.priority === 'ALTA' || t.priority === 'URGENTE').length, label: 'alta prioridad' },
      { value: list.filter((t) => t.status === 'POSPUESTA').length, label: 'pospuestas' },
    ];
  });

  protected focusTasks = computed(() =>
    this.filtered()
      .filter((t) => t.status !== 'COMPLETADA')
      .slice(0, 3)
      .map((t) => t.title),
  );

  protected readonly statusOrder: Record<TaskStatus, number> = {
    EN_PROGRESO: 0,
    PENDIENTE: 1,
    POSPUESTA: 2,
    COMPLETADA: 3,
  };

  protected sortedTasks = computed(() =>
    [...this.filtered()].sort(
      (a, b) => this.statusOrder[a.status] - this.statusOrder[b.status],
    ),
  );

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.loadError.set(false);
    this.http.get<Task[]>('/api/tasks').subscribe({
      next: (tasks) => {
        this.tasks.set(tasks);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.loadError.set(true);
      },
    });
  }

  protected updateFilters(patch: Partial<TaskFilters>): void {
    this.filters.update((f) => ({ ...f, ...patch }));
  }

  protected openCreateDrawer(): void {
    this.editingTask.set(null);
    this.taskForm.reset({ title: '', description: '', dueDate: '', priority: 'MEDIA', tags: '' });
    this.drawerOpen.set(true);
  }

  protected openEditDrawer(task: Task): void {
    this.editingTask.set(task);
    this.taskForm.patchValue({
      title: task.title,
      description: task.description ?? '',
      dueDate: task.dueDate ? task.dueDate.split('T')[0] : '',
      priority: task.priority,
      tags: (task.taskTags ?? []).map((t) => t.tag.name).join(', '),
    });
    this.drawerOpen.set(true);
  }

  protected closeDrawer(): void {
    this.drawerOpen.set(false);
    this.editingTask.set(null);
    this.saving.set(false);
  }

  protected save(): void {
    if (this.taskForm.invalid) {
      this.taskForm.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    const value = this.taskForm.getRawValue();
    const payload = {
      title: value.title,
      description: value.description || undefined,
      priority: value.priority,
      dueDate: value.dueDate || undefined,
      tags: value.tags,
    };

    const editing = this.editingTask();
    if (editing) {
      this.http.patch<Task>(`/api/tasks/${editing.id}`, payload).subscribe({
        next: (updated) => {
          this.tasks.update((list) => list.map((t) => (t.id === updated.id ? updated : t)));
          this.saving.set(false);
          this.closeDrawer();
        },
        error: () => this.saving.set(false),
      });
    } else {
      this.http.post<Task>('/api/tasks', payload).subscribe({
        next: (task) => {
          this.tasks.update((list) => [task, ...list]);
          this.saving.set(false);
          this.closeDrawer();
        },
        error: () => this.saving.set(false),
      });
    }
  }

  protected askRemove(task: Task): void {
    this.taskToDelete.set(task);
    this.confirmOpen.set(true);
  }

  protected cancelRemove(): void {
    this.taskToDelete.set(null);
    this.confirmOpen.set(false);
    this.deleting.set(false);
  }

  protected confirmRemove(): void {
    const task = this.taskToDelete();
    if (!task) return;
    this.deleting.set(true);
    this.http.delete(`/api/tasks/${task.id}`).subscribe({
      next: () => {
        this.tasks.update((list) => list.filter((t) => t.id !== task.id));
        this.deleting.set(false);
        this.taskToDelete.set(null);
        this.confirmOpen.set(false);
      },
      error: () => this.deleting.set(false),
    });
  }

  protected complete(taskId: string): void {
    this.http.post<Task>(`/api/tasks/${taskId}/complete`, {}).subscribe({
      next: (updated) => {
        this.tasks.update((list) => list.map((t) => (t.id === updated.id ? updated : t)));
      },
    });
  }

  private isToday(date: string | null): boolean {
    if (!date) return false;
    const d = new Date(date);
    const now = new Date();
    return (
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() &&
      d.getDate() === now.getDate()
    );
  }

  private isTodayOrOverdue(date: string | null): boolean {
    if (!date) return true;
    const d = new Date(date);
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    d.setHours(0, 0, 0, 0);
    return d <= now;
  }
}

