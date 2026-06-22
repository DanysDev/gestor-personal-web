import { TestBed, ComponentFixture } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Tasks } from './tasks';
import { Task, TaskStatus, TaskPriority } from '../../shared/models/models';

// ─── Helpers ──────────────────────────────────────────────────────────────────

let taskSeq = 0;
function makeTask(overrides: Partial<Task> = {}): Task {
  taskSeq++;
  return {
    id: `task-${taskSeq}`,
    userId: 'u1',
    title: `Tarea ${taskSeq}`,
    description: null,
    status: 'PENDIENTE' as TaskStatus,
    priority: 'MEDIA' as TaskPriority,
    dueDate: null,
    completedAt: null,
    archivedAt: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    area: null,
    taskTags: [],
    ...overrides,
  } as Task;
}

function todayISO(): string {
  return new Date().toISOString();
}

function pastISO(daysAgo = 3): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString();
}

function futureISO(daysAhead = 3): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return d.toISOString();
}

// ─── Accesores para propiedades protected ─────────────────────────────────────

function setTasks(c: Tasks, tasks: Task[]): void {
  (c as any).tasks.set(tasks);
}

function setFilters(c: Tasks, filters: { view: string; tag: string }): void {
  (c as any).filters.set(filters);
}

function filtered(c: Tasks): Task[] {
  return (c as any).filtered();
}

function stats(c: Tasks): { value: number; label: string }[] {
  return (c as any).stats();
}

function sortedTasks(c: Tasks): Task[] {
  return (c as any).sortedTasks();
}

function focusTasks(c: Tasks): string[] {
  return (c as any).focusTasks();
}

// ─── Suite ────────────────────────────────────────────────────────────────────

describe('Tasks — señales computadas', () => {
  let fixture: ComponentFixture<Tasks>;
  let component: Tasks;
  let http: HttpTestingController;

  beforeEach(async () => {
    taskSeq = 0;
    await TestBed.configureTestingModule({
      imports: [Tasks],
      providers: [
        provideZonelessChangeDetection(),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Tasks);
    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);

    // Vaciar la carga inicial del constructor
    fixture.detectChanges();
    http.expectOne('/api/tasks').flush([]);
  });

  afterEach(() => http.verify());

  // ─── filtered() — vista 'Hoy' ────────────────────────────────────────────

  describe("filtered() — vista 'Hoy'", () => {
    beforeEach(() => setFilters(component, { view: 'Hoy', tag: '' }));

    it('incluye tareas con dueDate hoy', () => {
      setTasks(component, [makeTask({ dueDate: todayISO() })]);
      expect(filtered(component).length).toBe(1);
    });

    it('incluye tareas vencidas (dueDate en el pasado)', () => {
      setTasks(component, [makeTask({ dueDate: pastISO(5) })]);
      expect(filtered(component).length).toBe(1);
    });

    it('incluye tareas sin dueDate (sin fecha = hoy por defecto)', () => {
      setTasks(component, [makeTask({ dueDate: null })]);
      expect(filtered(component).length).toBe(1);
    });

    it('excluye tareas con dueDate en el futuro', () => {
      setTasks(component, [makeTask({ dueDate: futureISO(2) })]);
      expect(filtered(component).length).toBe(0);
    });

    it('excluye tareas completadas aunque tengan dueDate hoy', () => {
      setTasks(component, [
        makeTask({ dueDate: todayISO(), status: 'COMPLETADA', completedAt: todayISO() }),
      ]);
      expect(filtered(component).length).toBe(0);
    });

    it('mix: devuelve solo las elegibles', () => {
      setTasks(component, [
        makeTask({ dueDate: todayISO() }),         // incluida
        makeTask({ dueDate: pastISO() }),           // incluida
        makeTask({ dueDate: futureISO() }),         // excluida
        makeTask({ status: 'COMPLETADA', completedAt: todayISO() }), // excluida
      ]);
      expect(filtered(component).length).toBe(2);
    });
  });

  // ─── filtered() — vista 'Proximas' ───────────────────────────────────────

  describe("filtered() — vista 'Proximas'", () => {
    beforeEach(() => setFilters(component, { view: 'Proximas', tag: '' }));

    it('incluye tareas con dueDate en el futuro', () => {
      setTasks(component, [makeTask({ dueDate: futureISO(2) })]);
      expect(filtered(component).length).toBe(1);
    });

    it('excluye tareas sin dueDate', () => {
      setTasks(component, [makeTask({ dueDate: null })]);
      expect(filtered(component).length).toBe(0);
    });

    it('excluye tareas con dueDate hoy', () => {
      setTasks(component, [makeTask({ dueDate: todayISO() })]);
      expect(filtered(component).length).toBe(0);
    });

    it('excluye tareas completadas con dueDate futuro', () => {
      setTasks(component, [
        makeTask({ dueDate: futureISO(3), status: 'COMPLETADA', completedAt: todayISO() }),
      ]);
      expect(filtered(component).length).toBe(0);
    });
  });

  // ─── filtered() — vista 'Pendientes' ─────────────────────────────────────

  describe("filtered() — vista 'Pendientes'", () => {
    beforeEach(() => setFilters(component, { view: 'Pendientes', tag: '' }));

    it('incluye PENDIENTE', () => {
      setTasks(component, [makeTask({ status: 'PENDIENTE' })]);
      expect(filtered(component).length).toBe(1);
    });

    it('incluye EN_PROGRESO', () => {
      setTasks(component, [makeTask({ status: 'EN_PROGRESO' })]);
      expect(filtered(component).length).toBe(1);
    });

    it('incluye POSPUESTA', () => {
      setTasks(component, [makeTask({ status: 'POSPUESTA' })]);
      expect(filtered(component).length).toBe(1);
    });

    it('excluye COMPLETADA', () => {
      setTasks(component, [makeTask({ status: 'COMPLETADA', completedAt: todayISO() })]);
      expect(filtered(component).length).toBe(0);
    });
  });

  // ─── filtered() — vista 'Completadas' ────────────────────────────────────

  describe("filtered() — vista 'Completadas'", () => {
    beforeEach(() => setFilters(component, { view: 'Completadas', tag: '' }));

    it('incluye solo COMPLETADA', () => {
      setTasks(component, [
        makeTask({ status: 'COMPLETADA', completedAt: todayISO() }),
        makeTask({ status: 'PENDIENTE' }),
        makeTask({ status: 'EN_PROGRESO' }),
      ]);
      expect(filtered(component).length).toBe(1);
    });

    it('devuelve lista vacía si no hay completadas', () => {
      setTasks(component, [makeTask({ status: 'PENDIENTE' }), makeTask({ status: 'POSPUESTA' })]);
      expect(filtered(component).length).toBe(0);
    });
  });

  // ─── filtered() — filtro por tag ─────────────────────────────────────────

  describe('filtered() — filtro de tag', () => {
    it('filtra por coincidencia exacta de tag', () => {
      setTasks(component, [
        makeTask({ taskTags: [{ tag: { id: 't1', name: 'angular' } }] }),
        makeTask({ taskTags: [{ tag: { id: 't2', name: 'react' } }] }),
      ]);
      setFilters(component, { view: 'Hoy', tag: 'angular' });
      expect(filtered(component).length).toBe(1);
    });

    it('filtro de tag es case-insensitive', () => {
      setTasks(component, [
        makeTask({ taskTags: [{ tag: { id: 't1', name: 'Angular' } }] }),
      ]);
      setFilters(component, { view: 'Hoy', tag: 'angular' });
      expect(filtered(component).length).toBe(1);
    });

    it('filtro de tag acepta coincidencia parcial', () => {
      setTasks(component, [
        makeTask({ taskTags: [{ tag: { id: 't1', name: 'refactoring' } }] }),
      ]);
      setFilters(component, { view: 'Hoy', tag: 'factor' });
      expect(filtered(component).length).toBe(1);
    });

    it('excluye tareas sin el tag buscado', () => {
      setTasks(component, [makeTask({ taskTags: [] })]);
      setFilters(component, { view: 'Hoy', tag: 'typescript' });
      expect(filtered(component).length).toBe(0);
    });

    it('sin filtro de tag devuelve todas las de la vista', () => {
      setTasks(component, [makeTask(), makeTask(), makeTask()]);
      setFilters(component, { view: 'Hoy', tag: '' });
      expect(filtered(component).length).toBe(3);
    });
  });

  // ─── stats() ─────────────────────────────────────────────────────────────

  describe('stats()', () => {
    it('cuenta completadas correctamente', () => {
      setTasks(component, [
        makeTask({ status: 'COMPLETADA', completedAt: todayISO() }),
        makeTask({ status: 'COMPLETADA', completedAt: todayISO() }),
        makeTask({ status: 'PENDIENTE' }),
      ]);
      expect(stats(component)[0]).toMatchObject({ value: 2, label: 'completadas' });
    });

    it('cuenta ALTA y URGENTE combinadas en alta prioridad', () => {
      setTasks(component, [
        makeTask({ priority: 'ALTA' }),
        makeTask({ priority: 'URGENTE' }),
        makeTask({ priority: 'MEDIA' }),
        makeTask({ priority: 'BAJA' }),
      ]);
      expect(stats(component)[1]).toMatchObject({ value: 2, label: 'alta prioridad' });
    });

    it('cuenta pospuestas', () => {
      setTasks(component, [
        makeTask({ status: 'POSPUESTA' }),
        makeTask({ status: 'PENDIENTE' }),
      ]);
      expect(stats(component)[2]).toMatchObject({ value: 1, label: 'pospuestas' });
    });

    it('stats() lee de tasks(), no de filtered() — independiente del filtro activo', () => {
      // Poner filtro 'Completadas' (excluye pendientes de filtered)
      setFilters(component, { view: 'Completadas', tag: '' });
      setTasks(component, [
        makeTask({ status: 'COMPLETADA', completedAt: todayISO() }),
        makeTask({ status: 'PENDIENTE' }),
      ]);
      // stats() debe contar 1 completada aunque el filtro solo muestre completadas
      expect(stats(component)[0].value).toBe(1);
    });

    it('todo en cero con lista vacía', () => {
      setTasks(component, []);
      stats(component).forEach((s) => expect(s.value).toBe(0));
    });
  });

  // ─── sortedTasks() ───────────────────────────────────────────────────────

  describe('sortedTasks()', () => {
    beforeEach(() => setFilters(component, { view: 'Pendientes', tag: '' }));

    it('ordena EN_PROGRESO > PENDIENTE > POSPUESTA > COMPLETADA', () => {
      setTasks(component, [
        makeTask({ status: 'COMPLETADA', completedAt: todayISO() }),
        makeTask({ status: 'POSPUESTA' }),
        makeTask({ status: 'PENDIENTE' }),
        makeTask({ status: 'EN_PROGRESO' }),
      ]);
      const order = sortedTasks(component).map((t) => t.status);
      expect(order).toEqual(['EN_PROGRESO', 'PENDIENTE', 'POSPUESTA']);
    });

    it('no muta el array de filtered()', () => {
      setTasks(component, [makeTask({ status: 'POSPUESTA' }), makeTask({ status: 'EN_PROGRESO' })]);
      const before = filtered(component).map((t) => t.status);
      sortedTasks(component);
      const after = filtered(component).map((t) => t.status);
      expect(before).toEqual(after);
    });
  });

  // ─── focusTasks() ────────────────────────────────────────────────────────

  describe('focusTasks()', () => {
    beforeEach(() => setFilters(component, { view: 'Hoy', tag: '' }));

    it('devuelve máximo 3 títulos', () => {
      setTasks(component, [
        makeTask({ title: 'T1' }),
        makeTask({ title: 'T2' }),
        makeTask({ title: 'T3' }),
        makeTask({ title: 'T4' }),
      ]);
      expect(focusTasks(component).length).toBe(3);
    });

    it('excluye tareas COMPLETADA', () => {
      setTasks(component, [
        makeTask({ title: 'Pendiente', status: 'PENDIENTE' }),
        makeTask({ title: 'Hecha', status: 'COMPLETADA', completedAt: todayISO() }),
      ]);
      expect(focusTasks(component)).toEqual(['Pendiente']);
    });

    it('devuelve solo los títulos (strings)', () => {
      setTasks(component, [makeTask({ title: 'Mi tarea importante' })]);
      expect(focusTasks(component)).toEqual(['Mi tarea importante']);
    });

    it('devuelve array vacío si no hay tareas en la vista', () => {
      setTasks(component, []);
      expect(focusTasks(component)).toEqual([]);
    });
  });
});
