import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { WeeklyReview } from '../../shared/models/models';

@Injectable({ providedIn: 'root' })
export class ReviewsDataService {
  private readonly http = inject(HttpClient);

  readonly review = signal<WeeklyReview | null>(null);
  readonly loading = signal(false);
  readonly error = signal(false);
  readonly weekOffset = signal(0);

  load(weekOffset: number = 0): void {
    this.loading.set(true);
    this.error.set(false);
    this.weekOffset.set(weekOffset);
    this.http.get<WeeklyReview>(`/api/reviews/weekly?weekOffset=${weekOffset}`).subscribe({
      next: (data) => {
        this.review.set(data);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.error.set(true);
      },
    });
  }
}
