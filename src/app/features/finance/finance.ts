import { Component, computed, inject, signal, OnInit } from '@angular/core';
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
import { Transaction, FinanceAccount, FinanceCategory } from '../../shared/models/models';
import { FinanceDataService, CreateTransactionPayload } from './finance.service';

@Component({
  selector: 'app-finance',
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
  templateUrl: './finance.html',
  styleUrls: ['./finance.scss'],
})
export class Finance implements OnInit {
  protected readonly data = inject(FinanceDataService);
  private readonly fb = inject(FormBuilder);

  // ─── Filter state ────────────────────────────────────────────────────────
  protected filterType = signal<'' | 'INGRESO' | 'GASTO'>('');
  protected filterMonth = signal(this.todayMonthStr());

  // ─── UI state ────────────────────────────────────────────────────────────
  protected drawerOpen = signal(false);
  protected editingTx = signal<Transaction | null>(null);
  protected confirmOpen = signal(false);
  protected txToDelete = signal<Transaction | null>(null);
  protected deleting = signal(false);
  protected accountDrawerOpen = signal(false);
  protected categoryDrawerOpen = signal(false);

  // ─── Account delete / transfer flow ──────────────────────────────────────
  protected accountToDelete = signal<FinanceAccount | null>(null);
  protected accountConfirmOpen = signal(false);
  protected accountTransferOpen = signal(false);
  protected accountTransferTargetId = signal('');
  protected transferringAccount = signal(false);

  // ─── Category delete / transfer flow ─────────────────────────────────────
  protected categoryToDelete = signal<FinanceCategory | null>(null);
  protected categoryConfirmOpen = signal(false);
  protected categoryTransferOpen = signal(false);
  protected categoryTransferTargetId = signal('');
  protected transferringCategory = signal(false);

  // ─── Forms ────────────────────────────────────────────────────────────────
  protected txForm = this.fb.nonNullable.group({
    description: ['', [Validators.required, Validators.maxLength(200)]],
    amount: [0, [Validators.required, Validators.min(0.01)]],
    type: ['GASTO' as 'INGRESO' | 'GASTO'],
    date: [this.todayStr()],
    categoryId: [''],
    accountId: [''],
    note: [''],
  });

  protected quickForm = this.fb.nonNullable.group({
    description: ['', [Validators.required, Validators.maxLength(200)]],
    amount: ['', [Validators.required]],
    type: ['GASTO' as 'INGRESO' | 'GASTO'],
  });

  protected accountForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(100)]],
    balance: [0, [Validators.min(0)]],
  });

  protected categoryForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(100)]],
    budget: [null as number | null],
    color: [''],
  });

  // ─── Computed from service ────────────────────────────────────────────────
  protected summary = this.data.summary;
  protected accounts = this.data.accounts;
  protected categories = this.data.categories;
  protected transactions = this.data.transactions;
  protected loading = this.data.loading;
  protected saving = this.data.saving;
  protected txLoading = this.data.txLoading;
  protected error = this.data.error;
  protected txError = this.data.txError;

  protected allCategoriesWithSpending = computed(() => {
    const cats = this.categories();
    const byCategory = this.summary()?.byCategory ?? [];
    return cats.map((cat) => {
      const spending = byCategory.find((b) => b.categoryId === cat.id);
      return {
        categoryId: cat.id,
        categoryName: cat.name,
        color: cat.color,
        budget: cat.budget,
        transactionCount: cat.transactionCount,
        spent: spending?.spent ?? 0,
        totalAmount: spending?.totalAmount ?? 0,
        percentage: spending?.percentage ?? null,
      };
    });
  });

  protected stats = computed(() => {
    const s = this.summary();
    return [
      { value: this.formatCurrency(s?.totalIncome ?? 0), label: 'ingresos' },
      { value: this.formatCurrency(s?.totalExpenses ?? 0), label: 'gastos' },
      { value: this.formatCurrency(s?.balance ?? 0), label: 'balance' },
    ];
  });

  protected drawerTitle = computed(() => (this.editingTx() ? 'Editar movimiento' : 'Nuevo movimiento'));
  protected drawerKicker = computed(() => (this.editingTx() ? 'Editar' : 'Registrar'));

  protected confirmMessage = computed(() => {
    const tx = this.txToDelete();
    return tx ? `Vas a eliminar "${tx.description}". Esta accion no se puede deshacer.` : '';
  });

  protected budgetAlerts = computed(() =>
    (this.summary()?.byCategory ?? []).filter(
      (c) => c.budget !== null && c.percentage !== null && c.percentage >= 75,
    ),
  );

  protected otherAccounts = computed(() => {
    const curr = this.accountToDelete();
    return curr ? this.accounts().filter((a) => a.id !== curr.id) : this.accounts();
  });

  protected otherCategories = computed(() => {
    const curr = this.categoryToDelete();
    return curr ? this.categories().filter((c) => c.id !== curr.id) : this.categories();
  });

  // ─── Retry ────────────────────────────────────────────────────────────────

  protected retryLoad(): void {
    this.data.loadSummary();
    this.data.loadCategories();
    this.applyFilters();
  }

  // ─── Lifecycle ────────────────────────────────────────────────────────────

  ngOnInit(): void {
    this.data.loadSummary();
    this.data.loadCategories();
    this.applyFilters();
  }

  // ─── Filters ──────────────────────────────────────────────────────────────

  protected applyFilters(): void {
    const month = this.filterMonth() || undefined;
    const type = this.filterType() || undefined;
    this.data.loadTransactions(month, type as 'INGRESO' | 'GASTO' | undefined);
  }

  protected setFilterType(type: '' | 'INGRESO' | 'GASTO'): void {
    this.filterType.set(type);
    this.applyFilters();
  }

  protected setFilterMonth(month: string): void {
    this.filterMonth.set(month);
    this.applyFilters();
  }

  // ─── Quick capture ────────────────────────────────────────────────────────

  protected async saveQuick(): Promise<void> {
    if (this.quickForm.invalid) {
      this.quickForm.markAllAsTouched();
      return;
    }
    const v = this.quickForm.getRawValue();
    const amount = parseFloat(v.amount);
    if (isNaN(amount) || amount <= 0) return;

    await this.data.createTransaction({
      type: v.type,
      amount,
      description: v.description,
      date: this.todayStr(),
    });
    this.quickForm.reset({ description: '', amount: '', type: 'GASTO' });
  }

  protected setQuickType(type: 'INGRESO' | 'GASTO'): void {
    this.quickForm.patchValue({ type });
  }

  // ─── Transaction CRUD ─────────────────────────────────────────────────────

  protected openCreateDrawer(): void {
    this.editingTx.set(null);
    this.txForm.reset({ description: '', amount: 0, type: 'GASTO', date: this.todayStr(), categoryId: '', accountId: '', note: '' });
    this.drawerOpen.set(true);
  }

  protected openEditDrawer(tx: Transaction): void {
    this.editingTx.set(tx);
    this.txForm.patchValue({
      description: tx.description,
      amount: tx.amount,
      type: tx.type,
      date: tx.date.split('T')[0],
      categoryId: tx.categoryId ?? '',
      accountId: tx.accountId ?? '',
      note: tx.note ?? '',
    });
    this.drawerOpen.set(true);
  }

  protected closeDrawer(): void {
    this.drawerOpen.set(false);
    this.editingTx.set(null);
  }

  protected async save(): Promise<void> {
    if (this.txForm.invalid) {
      this.txForm.markAllAsTouched();
      return;
    }
    const v = this.txForm.getRawValue();
    const payload: CreateTransactionPayload = {
      type: v.type,
      amount: v.amount,
      description: v.description,
      date: v.date,
      categoryId: v.categoryId || undefined,
      accountId: v.accountId || undefined,
      note: v.note || undefined,
    };

    const editing = this.editingTx();
    if (editing) {
      await this.data.updateTransaction(editing.id, payload);
    } else {
      await this.data.createTransaction(payload);
    }
    this.closeDrawer();
    this.applyFilters();
  }

  protected askRemove(tx: Transaction): void {
    this.txToDelete.set(tx);
    this.confirmOpen.set(true);
  }

  protected cancelRemove(): void {
    this.txToDelete.set(null);
    this.confirmOpen.set(false);
    this.deleting.set(false);
  }

  protected async confirmRemove(): Promise<void> {
    const tx = this.txToDelete();
    if (!tx) return;
    this.deleting.set(true);
    await this.data.removeTransaction(tx.id);
    this.deleting.set(false);
    this.txToDelete.set(null);
    this.confirmOpen.set(false);
    this.applyFilters();
  }

  // ─── Account delete / transfer ────────────────────────────────────────────

  protected askDeleteAccount(acc: FinanceAccount): void {
    this.accountToDelete.set(acc);
    if (acc.effectiveBalance === 0) {
      this.accountConfirmOpen.set(true);
    } else {
      this.accountTransferOpen.set(true);
    }
  }

  protected cancelDeleteAccount(): void {
    this.accountToDelete.set(null);
    this.accountConfirmOpen.set(false);
    this.accountTransferOpen.set(false);
    this.accountTransferTargetId.set('');
    this.transferringAccount.set(false);
  }

  protected async confirmDeleteAccount(): Promise<void> {
    const acc = this.accountToDelete();
    if (!acc) return;
    this.transferringAccount.set(true);
    await this.data.removeAccount(acc.id);
    this.transferringAccount.set(false);
    this.cancelDeleteAccount();
  }

  protected async transferAndDeleteAccount(): Promise<void> {
    const acc = this.accountToDelete();
    const targetId = this.accountTransferTargetId();
    if (!acc || !targetId) return;
    this.transferringAccount.set(true);
    await this.data.transferAccount(acc.id, targetId);
    this.transferringAccount.set(false);
    this.cancelDeleteAccount();
  }

  // ─── Category delete / transfer ───────────────────────────────────────────

  protected askDeleteCategory(cat: FinanceCategory): void {
    this.categoryToDelete.set(cat);
    if (cat.transactionCount === 0) {
      this.categoryConfirmOpen.set(true);
    } else {
      this.categoryTransferOpen.set(true);
    }
  }

  protected cancelDeleteCategory(): void {
    this.categoryToDelete.set(null);
    this.categoryConfirmOpen.set(false);
    this.categoryTransferOpen.set(false);
    this.categoryTransferTargetId.set('');
    this.transferringCategory.set(false);
  }

  protected async confirmDeleteCategory(): Promise<void> {
    const cat = this.categoryToDelete();
    if (!cat) return;
    this.transferringCategory.set(true);
    await this.data.removeCategory(cat.id);
    this.transferringCategory.set(false);
    this.cancelDeleteCategory();
  }

  protected async transferAndDeleteCategory(): Promise<void> {
    const cat = this.categoryToDelete();
    const targetId = this.categoryTransferTargetId();
    if (!cat || !targetId) return;
    this.transferringCategory.set(true);
    await this.data.transferCategory(cat.id, targetId);
    this.transferringCategory.set(false);
    this.cancelDeleteCategory();
  }

  // ─── Account drawer ───────────────────────────────────────────────────────

  protected openAccountDrawer(): void {
    this.accountForm.reset({ name: '', balance: 0 });
    this.accountDrawerOpen.set(true);
  }

  protected closeAccountDrawer(): void {
    this.accountDrawerOpen.set(false);
  }

  protected async saveAccount(): Promise<void> {
    if (this.accountForm.invalid) {
      this.accountForm.markAllAsTouched();
      return;
    }
    const v = this.accountForm.getRawValue();
    await this.data.createAccount({ name: v.name, balance: v.balance });
    this.data.loadSummary();
    this.closeAccountDrawer();
  }

  // ─── Category drawer ──────────────────────────────────────────────────────

  protected openCategoryDrawer(): void {
    this.categoryForm.reset({ name: '', budget: null, color: '' });
    this.categoryDrawerOpen.set(true);
  }

  protected closeCategoryDrawer(): void {
    this.categoryDrawerOpen.set(false);
  }

  protected async saveCategory(): Promise<void> {
    if (this.categoryForm.invalid) {
      this.categoryForm.markAllAsTouched();
      return;
    }
    const v = this.categoryForm.getRawValue();
    await this.data.createCategory({
      name: v.name,
      budget: v.budget ?? undefined,
      color: v.color || undefined,
    });
    this.data.loadCategories();
    this.closeCategoryDrawer();
  }

  // ─── Helpers ──────────────────────────────────────────────────────────────

  protected formatCurrency(value: number): string {
    return new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(value);
  }

  protected formatDate(dateStr: string): string {
    const d = new Date(dateStr);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);

    if (this.sameDay(d, today)) return 'Hoy';
    if (this.sameDay(d, yesterday)) return 'Ayer';
    return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
  }

  private sameDay(a: Date, b: Date): boolean {
    return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  }

  protected clamp(value: number, max: number): number {
    return value > max ? max : value;
  }

  protected countByType(type: 'INGRESO' | 'GASTO'): number {
    return this.transactions().filter((t) => t.type === type).length;
  }

  private todayStr(): string {
    return new Date().toISOString().split('T')[0];
  }

  private todayMonthStr(): string {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  }
}
