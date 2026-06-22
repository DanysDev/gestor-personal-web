import { Component, OnInit, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReviewsDataService } from './reviews.service';
import { Skeleton } from '../../shared/ui/skeleton';
import { ErrorState } from '../../shared/ui/error-state';

@Component({
  selector: 'app-reviews',
  standalone: true,
  imports: [CommonModule, Skeleton, ErrorState],
  templateUrl: './reviews.html',
  styleUrl: './reviews.scss',
})
export class Reviews implements OnInit {
  private readonly svc = inject(ReviewsDataService);

  readonly review = this.svc.review;
  readonly loading = this.svc.loading;
  readonly weekOffset = this.svc.weekOffset;
  readonly error = this.svc.error;

  readonly canGoForward = computed(() => this.weekOffset() < 0);

  readonly periodLabel = computed(() => {
    const r = this.review();
    if (!r) return '';
    const start = new Date(r.period.start);
    const end = new Date(r.period.end);
    const fmt = (d: Date) =>
      d.toLocaleDateString('es-ES', { day: '2-digit', month: 'short' });
    const label =
      r.period.weekOffset === 0
        ? 'Esta semana'
        : r.period.weekOffset === -1
          ? 'Semana pasada'
          : `Sem. ${r.period.weekNumber}`;
    return `${label} · ${fmt(start)} – ${fmt(end)} ${r.period.year}`;
  });

  readonly habitRateClass = computed(() => {
    const r = this.review();
    if (!r) return '';
    const rate = r.habits.completionRate;
    if (rate >= 80) return 'rate-excellent';
    if (rate >= 60) return 'rate-good';
    if (rate >= 40) return 'rate-fair';
    return 'rate-poor';
  });

  ngOnInit(): void {
    this.svc.load(0);
  }

  prevWeek(): void {
    this.svc.load(this.weekOffset() - 1);
  }

  nextWeek(): void {
    if (this.canGoForward()) {
      this.svc.load(this.weekOffset() + 1);
    }
  }

  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      minimumFractionDigits: 0,
    }).format(amount);
  }

  priorityClass(p: string): string {
    const map: Record<string, string> = {
      BAJA: 'low',
      MEDIA: 'medium',
      ALTA: 'high',
      URGENTE: 'urgent',
    };
    return map[p] ?? '';
  }

  barWidth(value: number, max: number): string {
    if (max === 0) return '0%';
    return `${Math.min(100, Math.round((value / max) * 100))}%`;
  }

  retry(): void {
    this.svc.load(this.weekOffset());
  }
}
