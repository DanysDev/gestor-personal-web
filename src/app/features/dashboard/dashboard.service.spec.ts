import { TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { DashboardDataService } from './dashboard.service';
import { DashboardSummary } from '../../shared/models/models';

const SUMMARY_URL = '/api/dashboard/summary';

function makeSummary(overrides: Partial<DashboardSummary> = {}): DashboardSummary {
  return {
    greeting: 'Hola, Usuario',
    tasks: { today: [], pendingCount: 0, completedToday: 0 },
    inbox: { pendingCount: 0, expensesPending: 0 },
    habits: { available: false, habits: [] },
    goals: { available: false, goals: [] },
    modules: { finance: { available: false, balance: 0 } },
    ...overrides,
  } as DashboardSummary;
}

describe('DashboardDataService', () => {
  let service: DashboardDataService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        DashboardDataService,
        provideZonelessChangeDetection(),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    service = TestBed.inject(DashboardDataService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  // ─── Estado inicial ────────────────────────────────────────────────────────

  describe('estado inicial', () => {
    it('summary es null', () => expect(service.summary()).toBeNull());
    it('loading es false', () => expect(service.loading()).toBe(false));
    it('loadError es false', () => expect(service.loadError()).toBe(false));
    it('capturing es false', () => expect(service.capturing()).toBe(false));
  });

  // ─── load() ───────────────────────────────────────────────────────────────

  describe('load()', () => {
    it('establece loading=true inmediatamente', () => {
      service.load();
      expect(service.loading()).toBe(true);
      http.expectOne(SUMMARY_URL).flush(makeSummary());
    });

    it('resetea loadError al llamar load()', () => {
      service.load();
      http.expectOne(SUMMARY_URL).error(new ProgressEvent('error'));

      service.load();
      expect(service.loadError()).toBe(false);
      http.expectOne(SUMMARY_URL).flush(makeSummary());
    });

    it('en éxito: establece summary y loading=false', () => {
      const data = makeSummary({ greeting: 'Buenos días' });
      service.load();
      http.expectOne(SUMMARY_URL).flush(data);

      expect(service.summary()).toEqual(data);
      expect(service.loading()).toBe(false);
      expect(service.loadError()).toBe(false);
    });

    it('en éxito: reemplaza el summary anterior', () => {
      service.load();
      http.expectOne(SUMMARY_URL).flush(makeSummary({ greeting: 'Primera carga' }));

      service.load();
      http.expectOne(SUMMARY_URL).flush(makeSummary({ greeting: 'Segunda carga' }));

      expect(service.summary()?.greeting).toBe('Segunda carga');
    });

    it('en error: loading=false y loadError=true', () => {
      service.load();
      http.expectOne(SUMMARY_URL).error(new ProgressEvent('error'));

      expect(service.loading()).toBe(false);
      expect(service.loadError()).toBe(true);
    });

    it('en error: summary permanece null', () => {
      service.load();
      http.expectOne(SUMMARY_URL).error(new ProgressEvent('error'));

      expect(service.summary()).toBeNull();
    });

    it('hace GET a la URL correcta', () => {
      service.load();
      const req = http.expectOne(SUMMARY_URL);
      expect(req.request.method).toBe('GET');
      req.flush(makeSummary());
    });
  });

  // ─── capture() ────────────────────────────────────────────────────────────

  describe('capture()', () => {
    it('establece capturing=true durante la petición', async () => {
      const p = service.capture('Comprar leche');
      expect(service.capturing()).toBe(true);
      http.expectOne('/api/inbox').flush({});
      await Promise.resolve(); // deja que la microtask post-await corra y llame load()
      http.expectOne(SUMMARY_URL).flush(makeSummary());
      await p;
    });

    it('capturing=false tras éxito', async () => {
      const p = service.capture('Idea genial');
      http.expectOne('/api/inbox').flush({});
      await Promise.resolve();
      http.expectOne(SUMMARY_URL).flush(makeSummary());
      await p;
      expect(service.capturing()).toBe(false);
    });

    it('capturing=false tras error (finally)', async () => {
      const p = service.capture('Algo').catch(() => {});
      http.expectOne('/api/inbox').error(new ProgressEvent('error'));
      await p;
      expect(service.capturing()).toBe(false);
    });

    it('POST a /api/inbox con content y suggestedType=TASK', async () => {
      const p = service.capture('Llamar al dentista');
      const req = http.expectOne('/api/inbox');
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual({ content: 'Llamar al dentista', suggestedType: 'TASK' });
      req.flush({});
      await Promise.resolve();
      http.expectOne(SUMMARY_URL).flush(makeSummary());
      await p;
    });

    it('tras éxito llama load() → GET /api/dashboard/summary', async () => {
      const p = service.capture('Recordatorio');
      http.expectOne('/api/inbox').flush({});
      await Promise.resolve();
      http.expectOne(SUMMARY_URL).flush(makeSummary());
      await p;
      // http.verify() en afterEach confirma que no sobran peticiones
    });
  });

  // ─── completeTask() ────────────────────────────────────────────────────────

  describe('completeTask()', () => {
    it('POST a la URL correcta con body vacío', () => {
      service.completeTask('task-abc');
      const req = http.expectOne('/api/tasks/task-abc/complete');
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual({});
      req.flush({});
      http.expectOne(SUMMARY_URL).flush(makeSummary());
    });

    it('tras éxito llama load() → GET /api/dashboard/summary', () => {
      service.completeTask('task-xyz');
      http.expectOne('/api/tasks/task-xyz/complete').flush({});
      http.expectOne(SUMMARY_URL).flush(makeSummary());
    });

    it('IDs distintos generan URLs distintas', () => {
      service.completeTask('id-1');
      http.expectOne('/api/tasks/id-1/complete').flush({});
      http.expectOne(SUMMARY_URL).flush(makeSummary());

      service.completeTask('id-2');
      http.expectOne('/api/tasks/id-2/complete').flush({});
      http.expectOne(SUMMARY_URL).flush(makeSummary());
    });
  });

  // ─── toggleHabit() ────────────────────────────────────────────────────────

  describe('toggleHabit()', () => {
    it('POST a la URL correcta', () => {
      service.toggleHabit('habit-1');
      const req = http.expectOne('/api/habits/habit-1/check-in');
      expect(req.request.method).toBe('POST');
      req.flush({ checked: true });
      http.expectOne(SUMMARY_URL).flush(makeSummary());
    });

    it('tras éxito llama load() → GET /api/dashboard/summary', () => {
      service.toggleHabit('habit-2');
      http.expectOne('/api/habits/habit-2/check-in').flush({ checked: false });
      http.expectOne(SUMMARY_URL).flush(makeSummary());
    });
  });
});
