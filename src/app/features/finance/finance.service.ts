import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import {
  FinanceSummary,
  FinanceAccount,
  FinanceCategory,
  Transaction,
} from '../../shared/models/models';

export interface CreateTransactionPayload {
  type: 'INGRESO' | 'GASTO';
  amount: number;
  description: string;
  date: string;
  accountId?: string;
  categoryId?: string;
  note?: string;
}

export interface CreateAccountPayload {
  name: string;
  balance?: number;
}

export interface CreateCategoryPayload {
  name: string;
  budget?: number;
  color?: string;
}

@Injectable({ providedIn: 'root' })
export class FinanceDataService {
  private readonly http = inject(HttpClient);

  readonly summary = signal<FinanceSummary | null>(null);
  readonly accounts = signal<FinanceAccount[]>([]);
  readonly categories = signal<FinanceCategory[]>([]);
  readonly transactions = signal<Transaction[]>([]);
  readonly loading = signal(false);
  readonly error = signal(false);
  readonly saving = signal(false);
  readonly txLoading = signal(false);
  readonly txError = signal(false);

  readonly currentMonth = signal(this.todayMonth());

  readonly totalIncome = computed(() => this.summary()?.totalIncome ?? 0);
  readonly totalExpenses = computed(() => this.summary()?.totalExpenses ?? 0);
  readonly balance = computed(() => this.summary()?.balance ?? 0);

  loadSummary(month?: string): void {
    this.loading.set(true);
    this.error.set(false);
    const m = month ?? this.currentMonth();
    this.http.get<FinanceSummary>(`/api/finance/summary?month=${m}`).subscribe({
      next: (data) => {
        this.summary.set(data);
        this.accounts.set(data.accounts);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.error.set(true);
      },
    });
  }

  loadTransactions(month?: string, type?: 'INGRESO' | 'GASTO'): void {
    this.txLoading.set(true);
    this.txError.set(false);
    const params: string[] = [];
    if (month) params.push(`month=${month}`);
    if (type) params.push(`type=${type}`);
    const query = params.length ? `?${params.join('&')}` : '';
    this.http.get<Transaction[]>(`/api/finance/transactions${query}`).subscribe({
      next: (txs) => {
        this.transactions.set(txs);
        this.txLoading.set(false);
      },
      error: () => {
        this.txLoading.set(false);
        this.txError.set(true);
      },
    });
  }

  loadCategories(): void {
    this.http.get<FinanceCategory[]>('/api/finance/categories').subscribe({
      next: (cats) => this.categories.set(cats),
    });
  }

  createTransaction(payload: CreateTransactionPayload): Promise<Transaction> {
    return new Promise((resolve, reject) => {
      this.saving.set(true);
      this.http.post<Transaction>('/api/finance/transactions', payload).subscribe({
        next: (tx) => {
          this.transactions.update((list) => [tx, ...list]);
          this.saving.set(false);
          this.refreshSummary();
          resolve(tx);
        },
        error: (err) => {
          this.saving.set(false);
          reject(err);
        },
      });
    });
  }

  updateTransaction(id: string, payload: Partial<CreateTransactionPayload>): Promise<Transaction> {
    return new Promise((resolve, reject) => {
      this.saving.set(true);
      this.http.patch<Transaction>(`/api/finance/transactions/${id}`, payload).subscribe({
        next: (tx) => {
          this.transactions.update((list) => list.map((t) => (t.id === id ? tx : t)));
          this.saving.set(false);
          this.refreshSummary();
          resolve(tx);
        },
        error: (err) => {
          this.saving.set(false);
          reject(err);
        },
      });
    });
  }

  removeTransaction(id: string): Promise<void> {
    return new Promise((resolve, reject) => {
      this.http.delete(`/api/finance/transactions/${id}`).subscribe({
        next: () => {
          this.transactions.update((list) => list.filter((t) => t.id !== id));
          this.refreshSummary();
          resolve();
        },
        error: reject,
      });
    });
  }

  createAccount(payload: CreateAccountPayload): Promise<FinanceAccount> {
    return new Promise((resolve, reject) => {
      this.saving.set(true);
      this.http.post<FinanceAccount>('/api/finance/accounts', payload).subscribe({
        next: (acc) => {
          this.accounts.update((list) => [...list, acc]);
          this.saving.set(false);
          resolve(acc);
        },
        error: (err) => {
          this.saving.set(false);
          reject(err?.error?.message ?? 'Error al crear la cuenta');
        },
      });
    });
  }

  removeAccount(id: string): Promise<void> {
    return new Promise((resolve, reject) => {
      this.http.delete(`/api/finance/accounts/${id}`).subscribe({
        next: () => {
          this.accounts.update((list) => list.filter((a) => a.id !== id));
          resolve();
        },
        error: reject,
      });
    });
  }

  createCategory(payload: CreateCategoryPayload): Promise<FinanceCategory> {
    return new Promise((resolve, reject) => {
      this.saving.set(true);
      this.http.post<FinanceCategory>('/api/finance/categories', payload).subscribe({
        next: (cat) => {
          this.categories.update((list) => [...list, cat].sort((a, b) => a.name.localeCompare(b.name)));
          this.saving.set(false);
          resolve(cat);
        },
        error: (err) => {
          this.saving.set(false);
          reject(err);
        },
      });
    });
  }

  removeCategory(id: string): Promise<void> {
    return new Promise((resolve, reject) => {
      this.http.delete(`/api/finance/categories/${id}`).subscribe({
        next: () => {
          this.categories.update((list) => list.filter((c) => c.id !== id));
          this.refreshSummary();
          resolve();
        },
        error: reject,
      });
    });
  }

  transferAccount(sourceId: string, targetId: string): Promise<void> {
    return new Promise((resolve, reject) => {
      this.saving.set(true);
      this.http.post(`/api/finance/accounts/${sourceId}/transfer`, { targetAccountId: targetId }).subscribe({
        next: () => {
          this.accounts.update((list) => list.filter((a) => a.id !== sourceId));
          this.saving.set(false);
          this.refreshSummary();
          resolve();
        },
        error: (err) => {
          this.saving.set(false);
          reject(err);
        },
      });
    });
  }

  transferCategory(sourceId: string, targetId: string): Promise<void> {
    return new Promise((resolve, reject) => {
      this.saving.set(true);
      this.http.post(`/api/finance/categories/${sourceId}/transfer`, { targetCategoryId: targetId }).subscribe({
        next: () => {
          this.categories.update((list) => list.filter((c) => c.id !== sourceId));
          this.saving.set(false);
          this.refreshSummary();
          resolve();
        },
        error: (err) => {
          this.saving.set(false);
          reject(err);
        },
      });
    });
  }

  private refreshSummary(): void {
    const m = this.currentMonth();
    this.http.get<FinanceSummary>(`/api/finance/summary?month=${m}`).subscribe({
      next: (data) => {
        this.summary.set(data);
        this.accounts.set(data.accounts);
      },
    });
  }

  private todayMonth(): string {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  }
}
