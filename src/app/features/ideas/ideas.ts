import { Component, computed, inject, signal, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Button } from '../../shared/ui/button';
import { Panel } from '../../shared/ui/panel';
import { EmptyState } from '../../shared/ui/empty-state';
import { Topbar } from '../../shared/ui/topbar';
import { Skeleton } from '../../shared/ui/skeleton';
import { ErrorState } from '../../shared/ui/error-state';
import { ConfirmDialog } from '../../shared/ui/confirm-dialog';
import { InboxItem, InboxItemStatus } from '../../shared/models/models';
import { IdeasService } from './ideas.service';

type IdeaFilter = 'TODAS' | 'PENDIENTE' | 'REVISANDO' | 'ACCIONABLE' | 'ARCHIVADO';

@Component({
  selector: 'app-ideas',
  imports: [ReactiveFormsModule, Topbar, Panel, EmptyState, Button, ConfirmDialog, Skeleton, ErrorState],
  templateUrl: './ideas.html',
  styleUrls: ['./ideas.scss'],
})
export class Ideas implements OnInit {
  protected readonly svc = inject(IdeasService);
  private readonly fb = inject(FormBuilder);

  protected captureForm = this.fb.nonNullable.group({
    content: ['', [Validators.required, Validators.maxLength(2000)]],
  });

  protected activeFilter = signal<IdeaFilter>('TODAS');
  protected convertConfirmOpen = signal(false);
  protected ideaToConvert = signal<InboxItem | null>(null);
  protected converting = signal(false);

  protected loading = this.svc.loading;
  protected saving = this.svc.saving;
  protected error = this.svc.error;

  protected filtered = computed(() => {
    const f = this.activeFilter();
    const all = this.svc.ideas();
    if (f === 'TODAS') return all.filter((i) => i.status !== 'ARCHIVADO');
    return all.filter((i) => i.status === f);
  });

  protected counts = computed(() => {
    const all = this.svc.ideas();
    return {
      PENDIENTE: all.filter((i) => i.status === 'PENDIENTE').length,
      REVISANDO: all.filter((i) => i.status === 'REVISANDO').length,
      ACCIONABLE: all.filter((i) => i.status === 'ACCIONABLE').length,
      CONVERTIDO: all.filter((i) => i.status === 'CONVERTIDO').length,
      ARCHIVADO: all.filter((i) => i.status === 'ARCHIVADO').length,
    };
  });

  ngOnInit(): void {
    this.svc.load();
  }

  protected async capture(): Promise<void> {
    if (this.captureForm.invalid) return;
    await this.svc.capture(this.captureForm.getRawValue().content);
    this.captureForm.reset({ content: '' });
  }

  protected setFilter(f: IdeaFilter): void {
    this.activeFilter.set(f);
  }

  protected async setStatus(idea: InboxItem, status: InboxItemStatus): Promise<void> {
    await this.svc.updateStatus(idea.id, status);
  }

  protected async archive(idea: InboxItem): Promise<void> {
    await this.svc.archive(idea.id);
  }

  protected askConvert(idea: InboxItem): void {
    this.ideaToConvert.set(idea);
    this.convertConfirmOpen.set(true);
  }

  protected cancelConvert(): void {
    this.ideaToConvert.set(null);
    this.convertConfirmOpen.set(false);
    this.converting.set(false);
  }

  protected async confirmConvert(): Promise<void> {
    const idea = this.ideaToConvert();
    if (!idea) return;
    this.converting.set(true);
    await this.svc.convertToTask(idea.id);
    this.converting.set(false);
    this.cancelConvert();
  }

  protected statusLabel(status: InboxItemStatus): string {
    const map: Record<string, string> = {
      PENDIENTE: 'Nueva',
      REVISANDO: 'Revisando',
      ACCIONABLE: 'Accionable',
      CONVERTIDO: 'Convertida',
      ARCHIVADO: 'Archivada',
    };
    return map[status] ?? status;
  }

  protected statusClass(status: InboxItemStatus): string {
    const map: Record<string, string> = {
      PENDIENTE: 'new',
      REVISANDO: 'reviewing',
      ACCIONABLE: 'actionable',
      CONVERTIDO: 'converted',
      ARCHIVADO: 'archived',
    };
    return map[status] ?? '';
  }

  protected formatDate(dateStr: string): string {
    return new Date(dateStr).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
  }

  protected truncate(text: string, max = 120): string {
    return text.length > max ? text.slice(0, max) + '…' : text;
  }
}
