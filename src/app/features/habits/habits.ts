import { Component, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Button } from '../../shared/ui/button';
import { Panel } from '../../shared/ui/panel';
import { EmptyState } from '../../shared/ui/empty-state';
import { DrawerSheet } from '../../shared/ui/drawer-sheet';
import { ConfirmDialog } from '../../shared/ui/confirm-dialog';
import { Topbar } from '../../shared/ui/topbar';
import { Skeleton } from '../../shared/ui/skeleton';
import { ErrorState } from '../../shared/ui/error-state';
import { Area, Goal, Habit, HabitFrequency, HabitSummary } from '../../shared/models/models';

@Component({
  selector: 'app-habits',
  imports: [
    ReactiveFormsModule,
    Topbar,
    Panel,
    EmptyState,
    DrawerSheet,
    ConfirmDialog,
    Button,
    Skeleton,
    ErrorState,
  ],
  templateUrl: './habits.html',
  styleUrls: ['./habits.scss'],
})
export class Habits {
  private readonly http = inject(HttpClient);
  private readonly fb = inject(FormBuilder);

  protected habits = signal<Habit[]>([]);
  protected areas = signal<Area[]>([]);
  protected goals = signal<Goal[]>([]);
  protected summary = signal<HabitSummary | null>(null);
  protected loading = signal(false);
  protected loadError = signal(false);

  protected drawerOpen = signal(false);
  protected editingHabit = signal<Habit | null>(null);
  protected saving = signal(false);

  protected confirmOpen = signal(false);
  protected habitToDelete = signal<Habit | null>(null);
  protected deleting = signal(false);

  protected habitForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(200)]],
    description: [''],
    frequency: ['DIARIO' as HabitFrequency],
    targetCount: [1],
    areaId: [''],
    goalId: [''],
  });

  protected activeHabits = computed(() => this.habits().filter((h) => h.active));

  protected todayCompleted = computed(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return this.activeHabits().filter((h) =>
      h.logs?.some((l) => new Date(l.date).getTime() === today.getTime()),
    ).length;
  });

  protected pendingCount = computed(() => this.activeHabits().length - this.todayCompleted());

  constructor() {
    this.load();
    this.loadAreas();
    this.loadGoals();
    this.loadSummary();
  }

  protected load(): void {
    this.loading.set(true);
    this.loadError.set(false);
    this.http.get<Habit[]>('/api/habits').subscribe({
      next: (habits) => {
        this.habits.set(habits);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.loadError.set(true);
      },
    });
  }

  protected loadSummary(): void {
    this.http.get<HabitSummary>('/api/habits/summary').subscribe({
      next: (s) => this.summary.set(s),
    });
  }

  protected loadAreas(): void {
    this.http.get<Area[]>('/api/areas').subscribe({
      next: (areas) => this.areas.set(areas),
    });
  }

  protected loadGoals(): void {
    this.http.get<Goal[]>('/api/goals').subscribe({
      next: (goals) => this.goals.set(goals),
    });
  }

  protected isDoneToday(habit: Habit): boolean {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return habit.logs?.some((l) => new Date(l.date).getTime() === today.getTime()) ?? false;
  }

  protected getStreak(habit: Habit): number {
    if (!habit.logs || habit.logs.length === 0) return 0;
    const sorted = [...habit.logs].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
    );
    let streak = 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    for (let i = 0; i < sorted.length; i++) {
      const expected = new Date(today);
      expected.setDate(expected.getDate() - i);
      const logDate = new Date(sorted[i].date);
      logDate.setHours(0, 0, 0, 0);
      if (logDate.getTime() === expected.getTime()) {
        streak++;
      } else {
        break;
      }
    }
    return streak;
  }

  protected toggleCheckIn(habit: Habit): void {
    this.http.post<{ checked: boolean }>(`/api/habits/${habit.id}/check-in`, {}).subscribe({
      next: () => {
        this.load();
        this.loadSummary();
      },
    });
  }

  protected openCreateDrawer(): void {
    this.editingHabit.set(null);
    this.habitForm.reset({
      name: '',
      description: '',
      frequency: 'DIARIO',
      targetCount: 1,
      areaId: '',
      goalId: '',
    });
    this.drawerOpen.set(true);
  }

  protected openEditDrawer(habit: Habit): void {
    this.editingHabit.set(habit);
    this.habitForm.patchValue({
      name: habit.name,
      description: habit.description ?? '',
      frequency: habit.frequency,
      targetCount: habit.targetCount,
      areaId: habit.areaId ?? '',
      goalId: habit.goalId ?? '',
    });
    this.drawerOpen.set(true);
  }

  protected closeDrawer(): void {
    this.drawerOpen.set(false);
    this.editingHabit.set(null);
    this.saving.set(false);
  }

  protected save(): void {
    if (this.habitForm.invalid) {
      this.habitForm.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    const value = this.habitForm.getRawValue();
    const payload = {
      name: value.name,
      description: value.description || undefined,
      frequency: value.frequency,
      targetCount: value.targetCount,
      areaId: value.areaId || undefined,
      goalId: value.goalId || undefined,
    };

    const editing = this.editingHabit();
    if (editing) {
      this.http.patch<Habit>(`/api/habits/${editing.id}`, payload).subscribe({
        next: (updated) => {
          this.habits.update((list) => list.map((h) => (h.id === updated.id ? updated : h)));
          this.closeDrawer();
          this.loadSummary();
        },
        error: () => this.saving.set(false),
      });
    } else {
      this.http.post<Habit>('/api/habits', payload).subscribe({
        next: (habit) => {
          this.habits.update((list) => [habit, ...list]);
          this.closeDrawer();
          this.loadSummary();
        },
        error: () => this.saving.set(false),
      });
    }
  }

  protected askRemove(habit: Habit): void {
    this.habitToDelete.set(habit);
    this.confirmOpen.set(true);
  }

  protected cancelRemove(): void {
    this.habitToDelete.set(null);
    this.confirmOpen.set(false);
    this.deleting.set(false);
  }

  protected confirmRemove(): void {
    const habit = this.habitToDelete();
    if (!habit) return;
    this.deleting.set(true);
    this.http.delete(`/api/habits/${habit.id}`).subscribe({
      next: () => {
        this.habits.update((list) => list.filter((h) => h.id !== habit.id));
        this.deleting.set(false);
        this.habitToDelete.set(null);
        this.confirmOpen.set(false);
        this.loadSummary();
      },
      error: () => this.deleting.set(false),
    });
  }

  protected readonly confirmMessage = computed(() => {
    const habit = this.habitToDelete();
    return habit
      ? `Vas a eliminar "${habit.name}". Esta accion no se puede deshacer.`
      : 'Esta accion no se puede deshacer.';
  });

  protected readonly summaryStats = computed(() => {
    const s = this.summary();
    if (!s) return [];
    return [
      { value: `${s.todayCompleted} / ${s.todayTotal}`, label: 'habitos hoy' },
      { value: `${s.bestStreak} dias`, label: s.bestStreakHabit ?? 'racha mayor' },
      { value: `${s.weeklyRate} %`, label: 'cumplimiento semanal' },
    ];
  });

  protected getWeekPattern(): { day: string; status: string }[] {
    const days = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const dayOfWeek = today.getDay() === 0 ? 6 : today.getDay() - 1;
    const weekStart = new Date(today);
    weekStart.setDate(today.getDate() - dayOfWeek);

    const allLogs = this.habits().flatMap((h) => h.logs ?? []);
    const totalHabits = this.activeHabits().length;

    return days.map((day, i) => {
      const date = new Date(weekStart);
      date.setDate(weekStart.getDate() + i);
      const dayLogs = allLogs.filter((l) => {
        const logDate = new Date(l.date);
        logDate.setHours(0, 0, 0, 0);
        return logDate.getTime() === date.getTime();
      });
      const isToday = date.getTime() === today.getTime();
      const isFuture = date.getTime() > today.getTime();

      if (isFuture) return { day, status: 'future' };
      if (isToday) return { day, status: 'today' };
      const ratio = totalHabits > 0 ? dayLogs.length / totalHabits : 0;
      if (ratio >= 0.8) return { day, status: 'complete' };
      if (ratio > 0) return { day, status: 'partial' };
      return { day, status: 'empty' };
    });
  }

  protected readonly impactList = computed(() => {
    const map = new Map<string, { goalTitle: string; count: number }>();
    for (const habit of this.activeHabits()) {
      if (habit.goal) {
        const existing = map.get(habit.goalId!);
        if (existing) {
          existing.count++;
        } else {
          map.set(habit.goalId!, { goalTitle: habit.goal.title, count: 1 });
        }
      }
    }
    return Array.from(map.values());
  });
}
