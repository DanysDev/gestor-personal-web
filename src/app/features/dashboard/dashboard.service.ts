import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { DashboardSummary, InboxItemType, Task } from '../../shared/models/models';

@Injectable({ providedIn: 'root' })
export class DashboardDataService {
  private readonly http = inject(HttpClient);

  readonly summary = signal<DashboardSummary | null>(null);
  readonly loading = signal(false);
  readonly loadError = signal(false);
  readonly capturing = signal(false);

  load(): void {
    this.loading.set(true);
    this.loadError.set(false);
    this.http.get<DashboardSummary>('/api/dashboard/summary').subscribe({
      next: (data) => {
        this.summary.set(data);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.loadError.set(true);
      },
    });
  }

  async capture(content: string): Promise<void> {
    this.capturing.set(true);
    try {
      await firstValueFrom(
        this.http.post('/api/inbox', { content, suggestedType: 'TASK' as InboxItemType }),
      );
      this.load();
    } finally {
      this.capturing.set(false);
    }
  }

  completeTask(taskId: string): void {
    this.http.post<Task>(`/api/tasks/${taskId}/complete`, {}).subscribe({
      next: () => this.load(),
    });
  }

  toggleHabit(habitId: string): void {
    this.http.post<{ checked: boolean }>(`/api/habits/${habitId}/check-in`, {}).subscribe({
      next: () => this.load(),
    });
  }
}
