import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { InboxItem, InboxItemStatus } from '../../shared/models/models';

@Injectable({ providedIn: 'root' })
export class IdeasService {
  private readonly http = inject(HttpClient);

  readonly ideas = signal<InboxItem[]>([]);
  readonly loading = signal(false);
  readonly error = signal(false);
  readonly saving = signal(false);

  load(): void {
    this.loading.set(true);
    this.error.set(false);
    this.http.get<InboxItem[]>('/api/inbox?suggestedType=IDEA').subscribe({
      next: (items) => {
        this.ideas.set(items);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.error.set(true);
      },
    });
  }

  capture(content: string): Promise<InboxItem> {
    return new Promise((resolve, reject) => {
      this.saving.set(true);
      this.http.post<InboxItem>('/api/inbox', { content, suggestedType: 'IDEA' }).subscribe({
        next: (item) => {
          this.ideas.update((list) => [item, ...list]);
          this.saving.set(false);
          resolve(item);
        },
        error: (err) => {
          this.saving.set(false);
          reject(err);
        },
      });
    });
  }

  updateStatus(id: string, status: InboxItemStatus): Promise<InboxItem> {
    return new Promise((resolve, reject) => {
      this.http.patch<InboxItem>(`/api/inbox/${id}`, { status }).subscribe({
        next: (item) => {
          this.ideas.update((list) => list.map((i) => (i.id === id ? item : i)));
          resolve(item);
        },
        error: reject,
      });
    });
  }

  archive(id: string): Promise<void> {
    return new Promise((resolve, reject) => {
      this.http.post(`/api/inbox/${id}/archive`, {}).subscribe({
        next: () => {
          this.ideas.update((list) => list.filter((i) => i.id !== id));
          resolve();
        },
        error: reject,
      });
    });
  }

  convertToTask(id: string): Promise<void> {
    return new Promise((resolve, reject) => {
      this.http.post(`/api/inbox/${id}/convert-task`, {}).subscribe({
        next: () => {
          this.ideas.update((list) =>
            list.map((i) => (i.id === id ? { ...i, status: 'CONVERTIDO' as InboxItemStatus } : i)),
          );
          resolve();
        },
        error: reject,
      });
    });
  }
}
