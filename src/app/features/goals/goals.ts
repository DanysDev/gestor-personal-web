import { Component, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Button } from '../../shared/ui/button';
import { Panel } from '../../shared/ui/panel';
import { EmptyState } from '../../shared/ui/empty-state';
import { MiniStats } from '../../shared/ui/mini-stats';
import { DrawerSheet } from '../../shared/ui/drawer-sheet';
import { ConfirmDialog } from '../../shared/ui/confirm-dialog';
import { Topbar } from '../../shared/ui/topbar';
import { Skeleton } from '../../shared/ui/skeleton';
import { ErrorState } from '../../shared/ui/error-state';
import { Area, Goal, GoalStatus, Milestone, MilestoneStatus } from '../../shared/models/models';

@Component({
  selector: 'app-goals',
  imports: [
    ReactiveFormsModule,
    Topbar,
    Panel,
    EmptyState,
    MiniStats,
    DrawerSheet,
    ConfirmDialog,
    Button,
    Skeleton,
    ErrorState,
  ],
  templateUrl: './goals.html',
  styleUrls: ['./goals.scss'],
})
export class Goals {
  private readonly http = inject(HttpClient);
  private readonly fb = inject(FormBuilder);

  protected goals = signal<Goal[]>([]);
  protected areas = signal<Area[]>([]);
  protected loading = signal(false);
  protected loadError = signal(false);

  protected drawerOpen = signal(false);
  protected editingGoal = signal<Goal | null>(null);
  protected saving = signal(false);

  protected milestoneDrawerOpen = signal(false);
  protected milestoneGoal = signal<Goal | null>(null);
  protected savingMilestone = signal(false);

  protected confirmOpen = signal(false);
  protected goalToDelete = signal<Goal | null>(null);
  protected deleting = signal(false);

  protected goalForm = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.maxLength(200)]],
    description: [''],
    targetDate: [''],
    areaId: [''],
  });

  protected milestoneForm = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.maxLength(200)]],
    targetDate: [''],
  });

  protected activeGoals = computed(() =>
    this.goals().filter((g) => g.status === 'ACTIVA'),
  );

  protected completedGoals = computed(() =>
    this.goals().filter((g) => g.status === 'COMPLETADA'),
  );

  protected primaryGoal = computed(() => this.activeGoals()[0] ?? null);

  protected primaryMilestonesCompleted = computed(() => {
    const primary = this.primaryGoal();
    return primary?.milestones?.filter((m) => m.status === 'COMPLETADO').length ?? 0;
  });

  protected primaryMilestonesTotal = computed(() => {
    const primary = this.primaryGoal();
    return primary?.milestones?.length ?? 0;
  });

  protected stats = computed(() => {
    const list = this.goals();
    return [
      { value: list.filter((g) => g.status === 'ACTIVA').length, label: 'activas' },
      { value: list.filter((g) => g.status === 'COMPLETADA').length, label: 'completadas' },
      { value: list.reduce((acc, g) => acc + (g.milestones?.length ?? 0), 0), label: 'hitos totales' },
    ];
  });

  protected areaDistribution = computed(() => {
    const active = this.activeGoals();
    const map = new Map<string, { name: string; color: string | null; count: number }>();
    for (const goal of active) {
      const areaName = goal.area?.name ?? 'Sin area';
      const key = goal.areaId ?? 'none';
      const existing = map.get(key);
      if (existing) {
        existing.count++;
      } else {
        map.set(key, { name: areaName, color: goal.area?.color ?? null, count: 1 });
      }
    }
    return Array.from(map.values());
  });

  constructor() {
    this.load();
    this.loadAreas();
  }

  protected load(): void {
    this.loading.set(true);
    this.loadError.set(false);
    this.http.get<Goal[]>('/api/goals').subscribe({
      next: (goals) => {
        this.goals.set(goals);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.loadError.set(true);
      },
    });
  }

  protected loadAreas(): void {
    this.http.get<Area[]>('/api/areas').subscribe({
      next: (areas) => this.areas.set(areas),
    });
  }

  protected openCreateDrawer(): void {
    this.editingGoal.set(null);
    this.goalForm.reset({ title: '', description: '', targetDate: '', areaId: '' });
    this.drawerOpen.set(true);
  }

  protected openEditDrawer(goal: Goal): void {
    this.editingGoal.set(goal);
    this.goalForm.patchValue({
      title: goal.title,
      description: goal.description ?? '',
      targetDate: goal.targetDate ? goal.targetDate.split('T')[0] : '',
      areaId: goal.areaId ?? '',
    });
    this.drawerOpen.set(true);
  }

  protected closeDrawer(): void {
    this.drawerOpen.set(false);
    this.editingGoal.set(null);
    this.saving.set(false);
  }

  protected save(): void {
    if (this.goalForm.invalid) {
      this.goalForm.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    const value = this.goalForm.getRawValue();
    const payload = {
      title: value.title,
      description: value.description || undefined,
      targetDate: value.targetDate || undefined,
      areaId: value.areaId || undefined,
    };

    const editing = this.editingGoal();
    if (editing) {
      this.http.patch<Goal>(`/api/goals/${editing.id}`, payload).subscribe({
        next: (updated) => {
          this.goals.update((list) => list.map((g) => (g.id === updated.id ? updated : g)));
          this.closeDrawer();
        },
        error: () => this.saving.set(false),
      });
    } else {
      this.http.post<Goal>('/api/goals', payload).subscribe({
        next: (goal) => {
          this.goals.update((list) => [goal, ...list]);
          this.closeDrawer();
        },
        error: () => this.saving.set(false),
      });
    }
  }

  protected openMilestoneDrawer(goal: Goal): void {
    this.milestoneGoal.set(goal);
    this.milestoneForm.reset({ title: '', targetDate: '' });
    this.milestoneDrawerOpen.set(true);
  }

  protected closeMilestoneDrawer(): void {
    this.milestoneDrawerOpen.set(false);
    this.milestoneGoal.set(null);
    this.savingMilestone.set(false);
  }

  protected saveMilestone(): void {
    if (this.milestoneForm.invalid) {
      this.milestoneForm.markAllAsTouched();
      return;
    }
    const goal = this.milestoneGoal();
    if (!goal) return;
    this.savingMilestone.set(true);
    const value = this.milestoneForm.getRawValue();
    this.http
      .post<Milestone>(`/api/goals/${goal.id}/milestones`, {
        title: value.title,
        targetDate: value.targetDate || undefined,
      })
      .subscribe({
        next: () => {
          this.load();
          this.closeMilestoneDrawer();
        },
        error: () => this.savingMilestone.set(false),
      });
  }

  protected toggleMilestone(goal: Goal, milestone: Milestone): void {
    const newStatus: MilestoneStatus =
      milestone.status === 'COMPLETADO' ? 'PENDIENTE' : 'COMPLETADO';
    this.http
      .patch<Milestone>(
        `/api/goals/${goal.id}/milestones/${milestone.id}`,
        { status: newStatus },
      )
      .subscribe({
        next: () => this.load(),
      });
  }

  protected askRemove(goal: Goal): void {
    this.goalToDelete.set(goal);
    this.confirmOpen.set(true);
  }

  protected cancelRemove(): void {
    this.goalToDelete.set(null);
    this.confirmOpen.set(false);
    this.deleting.set(false);
  }

  protected confirmRemove(): void {
    const goal = this.goalToDelete();
    if (!goal) return;
    this.deleting.set(true);
    this.http.delete(`/api/goals/${goal.id}`).subscribe({
      next: () => {
        this.goals.update((list) => list.filter((g) => g.id !== goal.id));
        this.deleting.set(false);
        this.goalToDelete.set(null);
        this.confirmOpen.set(false);
      },
      error: () => this.deleting.set(false),
    });
  }

  protected readonly confirmMessage = computed(() => {
    const goal = this.goalToDelete();
    return goal
      ? `Vas a eliminar "${goal.title}". Esta accion no se puede deshacer.`
      : 'Esta accion no se puede deshacer.';
  });

  protected statusLabel(status: GoalStatus): string {
    switch (status) {
      case 'ACTIVA': return 'En progreso';
      case 'PAUSADA': return 'Pausada';
      case 'COMPLETADA': return 'Completada';
      case 'ARCHIVADA': return 'Archivada';
    }
  }

  protected formatDate(date: string | null): string {
    if (!date) return 'Sin fecha';
    return new Date(date).toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
  }
}
