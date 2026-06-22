import { TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { FinanceDataService } from './finance.service';
import { FinanceSummary, FinanceAccount, FinanceCategory, Transaction } from '../../shared/models/models';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function makeSummary(overrides: Partial<FinanceSummary> = {}): FinanceSummary {
  return {
    month: '2026-06',
    totalIncome: 0,
    totalExpenses: 0,
    balance: 0,
    byCategory: [],
    accounts: [],
    recentTransactions: [],
    ...overrides,
  } as FinanceSummary;
}

function makeAccount(id = 'acc-1', name = 'Principal', balance = 0): FinanceAccount {
  return { id, userId: 'u1', name, balance, effectiveBalance: balance, createdAt: '', updatedAt: '', archivedAt: null } as FinanceAccount;
}

function makeCategory(id = 'cat-1', name = 'Alimentación'): FinanceCategory {
  return { id, userId: 'u1', name, budget: null, color: null, createdAt: '', transactionCount: 0 } as FinanceCategory;
}

function makeTx(id = 'tx-1', overrides: Partial<Transaction> = {}): Transaction {
  return {
    id,
    userId: 'u1',
    type: 'GASTO',
    amount: 50,
    description: 'Test',
    date: '2026-06-01',
    accountId: null,
    categoryId: null,
    note: null,
    createdAt: '',
    updatedAt: '',
    account: null,
    category: null,
    ...overrides,
  } as Transaction;
}

function currentYYYYMM(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

describe('FinanceDataService', () => {
  let service: FinanceDataService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        FinanceDataService,
        provideZonelessChangeDetection(),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    service = TestBed.inject(FinanceDataService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  // ─── Estado inicial ─────────────────────────────────────────────────────

  describe('estado inicial', () => {
    it('summary = null', () => expect(service.summary()).toBeNull());
    it('accounts = []', () => expect(service.accounts()).toEqual([]));
    it('categories = []', () => expect(service.categories()).toEqual([]));
    it('transactions = []', () => expect(service.transactions()).toEqual([]));
    it('loading = false', () => expect(service.loading()).toBe(false));
    it('error = false', () => expect(service.error()).toBe(false));
    it('saving = false', () => expect(service.saving()).toBe(false));
    it('txLoading = false', () => expect(service.txLoading()).toBe(false));
    it('txError = false', () => expect(service.txError()).toBe(false));
  });

  // ─── Computed ────────────────────────────────────────────────────────────

  describe('computed signals derivados de summary', () => {
    it('totalIncome = 0 cuando summary es null', () => expect(service.totalIncome()).toBe(0));
    it('totalExpenses = 0 cuando summary es null', () => expect(service.totalExpenses()).toBe(0));
    it('balance = 0 cuando summary es null', () => expect(service.balance()).toBe(0));

    it('refleja totalIncome del summary cargado', () => {
      service.loadSummary();
      http.expectOne((r) => r.url.includes('/api/finance/summary')).flush(makeSummary({ totalIncome: 2500 }));
      expect(service.totalIncome()).toBe(2500);
    });

    it('refleja balance negativo correctamente', () => {
      service.loadSummary();
      http.expectOne((r) => r.url.includes('/api/finance/summary')).flush(makeSummary({ balance: -350 }));
      expect(service.balance()).toBe(-350);
    });
  });

  // ─── loadSummary() ────────────────────────────────────────────────────────

  describe('loadSummary()', () => {
    it('establece loading=true inmediatamente', () => {
      service.loadSummary();
      expect(service.loading()).toBe(true);
      http.expectOne((r) => r.url.includes('/api/finance/summary')).flush(makeSummary());
    });

    it('usa el mes actual en la URL si no se proporciona mes', () => {
      service.loadSummary();
      const req = http.expectOne((r) => r.url.includes('/api/finance/summary'));
      expect(req.request.url).toContain(`month=${currentYYYYMM()}`);
      req.flush(makeSummary());
    });

    it('usa el mes proporcionado en la URL', () => {
      service.loadSummary('2026-01');
      const req = http.expectOne((r) => r.url.includes('/api/finance/summary'));
      expect(req.request.url).toContain('month=2026-01');
      req.flush(makeSummary());
    });

    it('en éxito: summary y accounts actualizados, loading=false, error=false', () => {
      const acc = makeAccount();
      service.loadSummary();
      http.expectOne((r) => r.url.includes('/api/finance/summary')).flush(
        makeSummary({ totalIncome: 1000, accounts: [acc] }),
      );
      expect(service.loading()).toBe(false);
      expect(service.error()).toBe(false);
      expect(service.summary()?.totalIncome).toBe(1000);
      expect(service.accounts()).toEqual([acc]);
    });

    it('en error: loading=false, error=true, summary sin cambios', () => {
      service.loadSummary();
      http.expectOne((r) => r.url.includes('/api/finance/summary')).error(new ProgressEvent('error'));
      expect(service.loading()).toBe(false);
      expect(service.error()).toBe(true);
      expect(service.summary()).toBeNull();
    });

    it('resetea error al volver a llamar', () => {
      service.loadSummary();
      http.expectOne((r) => r.url.includes('/api/finance/summary')).error(new ProgressEvent('error'));
      service.loadSummary();
      expect(service.error()).toBe(false);
      http.expectOne((r) => r.url.includes('/api/finance/summary')).flush(makeSummary());
    });
  });

  // ─── loadTransactions() ───────────────────────────────────────────────────

  describe('loadTransactions()', () => {
    it('GET sin parámetros: /api/finance/transactions', () => {
      service.loadTransactions();
      const req = http.expectOne('/api/finance/transactions');
      expect(req.request.method).toBe('GET');
      req.flush([]);
    });

    it('incluye month en la query string', () => {
      service.loadTransactions('2026-05');
      const req = http.expectOne((r) => r.url.includes('/api/finance/transactions'));
      expect(req.request.url).toContain('month=2026-05');
      req.flush([]);
    });

    it('incluye type en la query string', () => {
      service.loadTransactions(undefined, 'INGRESO');
      const req = http.expectOne((r) => r.url.includes('/api/finance/transactions'));
      expect(req.request.url).toContain('type=INGRESO');
      req.flush([]);
    });

    it('incluye month y type juntos', () => {
      service.loadTransactions('2026-06', 'GASTO');
      const req = http.expectOne((r) => r.url.includes('/api/finance/transactions'));
      expect(req.request.url).toContain('month=2026-06');
      expect(req.request.url).toContain('type=GASTO');
      req.flush([]);
    });

    it('en éxito: establece transactions y txLoading=false', () => {
      const txs = [makeTx('tx-1'), makeTx('tx-2')];
      service.loadTransactions();
      http.expectOne('/api/finance/transactions').flush(txs);
      expect(service.transactions()).toEqual(txs);
      expect(service.txLoading()).toBe(false);
    });

    it('en error: txError=true, txLoading=false', () => {
      service.loadTransactions();
      http.expectOne('/api/finance/transactions').error(new ProgressEvent('error'));
      expect(service.txLoading()).toBe(false);
      expect(service.txError()).toBe(true);
    });

    it('txLoading=true inmediatamente', () => {
      service.loadTransactions();
      expect(service.txLoading()).toBe(true);
      http.expectOne('/api/finance/transactions').flush([]);
    });
  });

  // ─── loadCategories() ─────────────────────────────────────────────────────

  describe('loadCategories()', () => {
    it('GET /api/finance/categories y establece signal', () => {
      const cats = [makeCategory('cat-1', 'Ocio'), makeCategory('cat-2', 'Salud')];
      service.loadCategories();
      http.expectOne('/api/finance/categories').flush(cats);
      expect(service.categories()).toEqual(cats);
    });
  });

  // ─── createTransaction() ──────────────────────────────────────────────────

  describe('createTransaction()', () => {
    const payload = { type: 'GASTO' as const, amount: 89.5, description: 'Mercadona', date: '2026-06-10' };

    it('saving=true durante la operación', () => {
      service.createTransaction(payload);
      expect(service.saving()).toBe(true);
      http.expectOne('/api/finance/transactions').flush(makeTx());
      http.expectOne((r) => r.url.includes('/api/finance/summary')).flush(makeSummary());
    });

    it('POST al endpoint correcto con el payload', () => {
      service.createTransaction(payload);
      const req = http.expectOne('/api/finance/transactions');
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual(payload);
      req.flush(makeTx());
      http.expectOne((r) => r.url.includes('/api/finance/summary')).flush(makeSummary());
    });

    it('PREPEND a la lista existente (nueva tx primera)', async () => {
      service.transactions.set([makeTx('old-1'), makeTx('old-2')]);
      const newTx = makeTx('new-tx');
      const p = service.createTransaction(payload);
      http.expectOne('/api/finance/transactions').flush(newTx);
      http.expectOne((r) => r.url.includes('/api/finance/summary')).flush(makeSummary());
      await p;
      expect(service.transactions()[0].id).toBe('new-tx');
      expect(service.transactions().length).toBe(3);
    });

    it('saving=false tras éxito y resuelve con la transacción', async () => {
      const newTx = makeTx('resolved-tx');
      const p = service.createTransaction(payload);
      http.expectOne('/api/finance/transactions').flush(newTx);
      http.expectOne((r) => r.url.includes('/api/finance/summary')).flush(makeSummary());
      const result = await p;
      expect(service.saving()).toBe(false);
      expect(result.id).toBe('resolved-tx');
    });

    it('llama refreshSummary tras éxito', async () => {
      const p = service.createTransaction(payload);
      http.expectOne('/api/finance/transactions').flush(makeTx());
      const refreshReq = http.expectOne((r) => r.url.includes('/api/finance/summary'));
      expect(refreshReq.request.method).toBe('GET');
      refreshReq.flush(makeSummary());
      await p;
    });

    it('saving=false y rechaza en error', async () => {
      const p = service.createTransaction(payload).catch((e) => e);
      http.expectOne('/api/finance/transactions').error(new ProgressEvent('error'));
      await p;
      expect(service.saving()).toBe(false);
    });
  });

  // ─── updateTransaction() ──────────────────────────────────────────────────

  describe('updateTransaction()', () => {
    it('PATCH a la URL correcta', async () => {
      service.transactions.set([makeTx('tx-edit')]);
      const p = service.updateTransaction('tx-edit', { amount: 99 });
      const req = http.expectOne('/api/finance/transactions/tx-edit');
      expect(req.request.method).toBe('PATCH');
      expect(req.request.body).toEqual({ amount: 99 });
      req.flush(makeTx('tx-edit', { amount: 99 }));
      http.expectOne((r) => r.url.includes('/api/finance/summary')).flush(makeSummary());
      await p;
    });

    it('actualiza la transacción en la lista (inmutable)', async () => {
      service.transactions.set([makeTx('tx-1', { amount: 10 }), makeTx('tx-2', { amount: 20 })]);
      const updated = makeTx('tx-1', { amount: 99 });
      const p = service.updateTransaction('tx-1', { amount: 99 });
      http.expectOne('/api/finance/transactions/tx-1').flush(updated);
      http.expectOne((r) => r.url.includes('/api/finance/summary')).flush(makeSummary());
      await p;
      expect(service.transactions().find((t) => t.id === 'tx-1')?.amount).toBe(99);
      expect(service.transactions().length).toBe(2);
    });
  });

  // ─── removeTransaction() ──────────────────────────────────────────────────

  describe('removeTransaction()', () => {
    it('DELETE a la URL correcta', async () => {
      service.transactions.set([makeTx('tx-del')]);
      const p = service.removeTransaction('tx-del');
      const req = http.expectOne('/api/finance/transactions/tx-del');
      expect(req.request.method).toBe('DELETE');
      req.flush(null);
      http.expectOne((r) => r.url.includes('/api/finance/summary')).flush(makeSummary());
      await p;
    });

    it('elimina de la lista por id', async () => {
      service.transactions.set([makeTx('keep-1'), makeTx('del-me'), makeTx('keep-2')]);
      const p = service.removeTransaction('del-me');
      http.expectOne('/api/finance/transactions/del-me').flush(null);
      http.expectOne((r) => r.url.includes('/api/finance/summary')).flush(makeSummary());
      await p;
      expect(service.transactions().map((t) => t.id)).toEqual(['keep-1', 'keep-2']);
    });

    it('llama refreshSummary y resuelve', async () => {
      service.transactions.set([makeTx('tx-1')]);
      const p = service.removeTransaction('tx-1');
      http.expectOne('/api/finance/transactions/tx-1').flush(null);
      http.expectOne((r) => r.url.includes('/api/finance/summary')).flush(makeSummary());
      await expect(p).resolves.toBeUndefined();
    });
  });

  // ─── createAccount() ──────────────────────────────────────────────────────

  describe('createAccount()', () => {
    it('POST a /api/finance/accounts con payload correcto', async () => {
      const p = service.createAccount({ name: 'Ahorro', balance: 500 });
      const req = http.expectOne('/api/finance/accounts');
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual({ name: 'Ahorro', balance: 500 });
      req.flush(makeAccount('acc-new', 'Ahorro', 500));
      await p;
    });

    it('appends la nueva cuenta a la lista', async () => {
      service.accounts.set([makeAccount('acc-1')]);
      const p = service.createAccount({ name: 'Ahorro' });
      http.expectOne('/api/finance/accounts').flush(makeAccount('acc-new', 'Ahorro'));
      await p;
      expect(service.accounts().length).toBe(2);
      expect(service.accounts()[1].id).toBe('acc-new');
    });

    it('saving=true durante, saving=false tras éxito', async () => {
      const p = service.createAccount({ name: 'Test' });
      expect(service.saving()).toBe(true);
      http.expectOne('/api/finance/accounts').flush(makeAccount());
      await p;
      expect(service.saving()).toBe(false);
    });

    it('en error: saving=false y rechaza', async () => {
      const p = service.createAccount({ name: 'Duplicado' }).catch((e) => e);
      http.expectOne('/api/finance/accounts').error(new ProgressEvent('error'));
      await p;
      expect(service.saving()).toBe(false);
    });
  });

  // ─── removeAccount() ──────────────────────────────────────────────────────

  describe('removeAccount()', () => {
    it('DELETE a la URL correcta y elimina de la lista', async () => {
      service.accounts.set([makeAccount('acc-1'), makeAccount('acc-2')]);
      const p = service.removeAccount('acc-1');
      http.expectOne('/api/finance/accounts/acc-1').flush(null);
      await p;
      expect(service.accounts().map((a) => a.id)).toEqual(['acc-2']);
    });
  });

  // ─── createCategory() ─────────────────────────────────────────────────────

  describe('createCategory()', () => {
    it('POST a /api/finance/categories', async () => {
      const p = service.createCategory({ name: 'Ocio', budget: 200 });
      const req = http.expectOne('/api/finance/categories');
      expect(req.request.method).toBe('POST');
      req.flush(makeCategory('cat-new', 'Ocio'));
      await p;
    });

    it('ordena las categorías alfabéticamente tras añadir', async () => {
      service.categories.set([makeCategory('c1', 'Zebra'), makeCategory('c2', 'Mango')]);
      const p = service.createCategory({ name: 'Apple' });
      http.expectOne('/api/finance/categories').flush(makeCategory('c3', 'Apple'));
      await p;
      expect(service.categories().map((c) => c.name)).toEqual(['Apple', 'Mango', 'Zebra']);
    });

    it('saving=true durante, saving=false tras éxito', async () => {
      const p = service.createCategory({ name: 'Nueva' });
      expect(service.saving()).toBe(true);
      http.expectOne('/api/finance/categories').flush(makeCategory());
      await p;
      expect(service.saving()).toBe(false);
    });
  });

  // ─── removeCategory() ─────────────────────────────────────────────────────

  describe('removeCategory()', () => {
    it('DELETE y elimina de la lista, llama refreshSummary', async () => {
      service.categories.set([makeCategory('c1', 'Alimentación'), makeCategory('c2', 'Ocio')]);
      const p = service.removeCategory('c1');
      http.expectOne('/api/finance/categories/c1').flush(null);
      http.expectOne((r) => r.url.includes('/api/finance/summary')).flush(makeSummary());
      await p;
      expect(service.categories().map((c) => c.id)).toEqual(['c2']);
    });
  });

  // ─── transferAccount() ────────────────────────────────────────────────────

  describe('transferAccount()', () => {
    it('POST a la URL correcta con targetAccountId', async () => {
      service.accounts.set([makeAccount('src'), makeAccount('tgt')]);
      const p = service.transferAccount('src', 'tgt');
      const req = http.expectOne('/api/finance/accounts/src/transfer');
      expect(req.request.body).toEqual({ targetAccountId: 'tgt' });
      req.flush(null);
      http.expectOne((r) => r.url.includes('/api/finance/summary')).flush(makeSummary());
      await p;
    });

    it('elimina la cuenta origen de la lista', async () => {
      service.accounts.set([makeAccount('src'), makeAccount('tgt')]);
      const p = service.transferAccount('src', 'tgt');
      http.expectOne('/api/finance/accounts/src/transfer').flush(null);
      // refreshSummary() sobreescribe accounts con data.accounts → pasar [tgt] para reflejar estado real
      http.expectOne((r) => r.url.includes('/api/finance/summary')).flush(
        makeSummary({ accounts: [makeAccount('tgt')] }),
      );
      await p;
      expect(service.accounts().map((a) => a.id)).toEqual(['tgt']);
    });

    it('saving=true durante, saving=false tras éxito', async () => {
      service.accounts.set([makeAccount('src'), makeAccount('tgt')]);
      const p = service.transferAccount('src', 'tgt');
      expect(service.saving()).toBe(true);
      http.expectOne('/api/finance/accounts/src/transfer').flush(null);
      http.expectOne((r) => r.url.includes('/api/finance/summary')).flush(makeSummary());
      await p;
      expect(service.saving()).toBe(false);
    });
  });
});
