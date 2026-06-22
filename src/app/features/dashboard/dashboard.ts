import { Component, inject, computed } from '@angular/core';
import { Router } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Button } from '../../shared/ui/button';
import { Panel } from '../../shared/ui/panel';
import { EmptyState } from '../../shared/ui/empty-state';
import { Topbar } from '../../shared/ui/topbar';
import { Skeleton } from '../../shared/ui/skeleton';
import { ErrorState } from '../../shared/ui/error-state';
import { DashboardDataService } from './dashboard.service';

@Component({
  selector: 'app-dashboard',
  imports: [
    ReactiveFormsModule,
    Topbar,
    Panel,
    EmptyState,
    Button,
    Skeleton,
    ErrorState,
  ],
  templateUrl: './dashboard.html',
  styleUrls: ['./dashboard.scss'],
})
export class Dashboard {
  private readonly data = inject(DashboardDataService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);

  protected readonly summary = this.data.summary;
  protected readonly loading = this.data.loading;
  protected readonly loadError = this.data.loadError;
  protected readonly capturing = this.data.capturing;

  protected captureForm = this.fb.nonNullable.group({
    content: ['', [Validators.required, Validators.maxLength(2000)]],
  });

  protected readonly todayLabel = computed(() => {
    const now = new Date();
    const days = ['Domingo', 'Lunes', 'Martes', 'Miercoles', 'Jueves', 'Viernes', 'Sabado'];
    const months = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
    return `${days[now.getDay()]}, ${now.getDate()} de ${months[now.getMonth()]}`;
  });

  protected readonly topbarTitle = computed(() => {
    const s = this.summary();
    if (!s) return 'Tu centro de mando diario';
    return `${s.greeting}, es tu centro de mando diario`;
  });

  protected readonly todayTasks = computed(() => this.summary()?.tasks.today ?? []);
  protected readonly financeData = computed(() => this.summary()?.modules.finance ?? null);
  protected readonly pendingCount = computed(() => this.summary()?.tasks.pendingCount ?? 0);
  protected readonly completedToday = computed(() => this.summary()?.tasks.completedToday ?? 0);
  protected readonly inboxPending = computed(() => this.summary()?.inbox.pendingCount ?? 0);
  protected readonly inboxExpenses = computed(() => this.summary()?.inbox.expensesPending ?? 0);
  protected readonly habitsData = computed(() => this.summary()?.habits ?? null);
  protected readonly goalsData = computed(() => this.summary()?.goals ?? null);
  protected readonly habitsAvailable = computed(() => {
    const h = this.habitsData();
    return h?.available === true && (h.habits?.length ?? 0) > 0;
  });
  protected readonly goalsAvailable = computed(() => {
    const g = this.goalsData();
    return g?.available === true && (g.goals?.length ?? 0) > 0;
  });

  constructor() {
    this.data.load();
  }

  protected load(): void {
    this.data.load();
  }

  protected async capture(): Promise<void> {
    if (this.captureForm.invalid) {
      this.captureForm.markAllAsTouched();
      return;
    }
    const content = this.captureForm.getRawValue().content;
    await this.data.capture(content);
    this.captureForm.reset({ content: '' });
  }

  protected completeTask(taskId: string): void {
    this.data.completeTask(taskId);
  }

  protected toggleHabit(habitId: string): void {
    this.data.toggleHabit(habitId);
  }

  protected goTo(path: string): void {
    this.router.navigate([path]);
  }

  protected formatCurrency(value: number): string {
    return new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(value);
  }
}
