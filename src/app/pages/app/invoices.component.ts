import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { usePageTitle } from '@app/core/page-title';
import { SubService } from '@app/core/services/sub.service';
import { UiService } from '@app/core/services/ui.service';
import { useLang } from '@app/core/use-lang';
import { filterInvoices, paginate, sortInvoicesByDateDesc, type InvoiceFilters } from '../../data/query';
import { planById } from '../../data/mock';
import { formatCurrency, formatDate } from '../../lib/format';
import { PageHeaderComponent } from '../../components/app/page-header.component';
import { KpiCardComponent } from '../../components/mb/kpi-card.component';
import { InvoiceFilterBarComponent } from '../../components/mb/invoice-filter-bar.component';
import { InvoicesTableComponent } from '../../components/mb/invoices-table.component';
import { InvoiceStatusPillComponent } from '../../components/mb/invoice-status-pill.component';
import { PaginationComponent } from '../../components/ui/pagination.component';
import { DrawerComponent } from '../../components/ui/drawer.component';
import { EmptyStateComponent } from '../../components/ui/empty-state.component';
import { IconComponent } from '../../components/ui/icon-base.component';
import type { Invoice } from '../../data/types';

const PAGE_SIZE = 10;

@Component({
  selector: 'app-invoices-page',
  standalone: true,
  imports: [
    TranslocoModule, PageHeaderComponent, KpiCardComponent, InvoiceFilterBarComponent,
    InvoicesTableComponent, InvoiceStatusPillComponent, PaginationComponent, DrawerComponent,
    EmptyStateComponent, IconComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      <app-page-header
        [title]="t('invoices.title')"
        [subtitle]="t('invoices.subtitle')"
        [crumbs]="[{ label: t('appNav.dashboard'), href: '/app', icon: 'dashboard' }, { label: t('invoices.title') }]"
      />

      <div class="mb-6 grid gap-4 sm:grid-cols-3">
        <app-kpi-card [title]="t('invoices.kpis.collected')" [value]="formatCurrency(totals().paidSum, lang())" icon="check-circle" accent="success" />
        <app-kpi-card [title]="t('invoices.kpis.failed')" [value]="formatCurrency(totals().failedSum, lang())" icon="alert-triangle" accent="error" [hint]="t('invoices.kpis.failedCount', { count: totals().failed })" />
        <app-kpi-card [title]="t('invoices.kpis.pending')" [value]="totals().pending.toString()" icon="clock" accent="warning" />
      </div>

      <div class="space-y-4">
        <app-invoice-filter-bar [filters]="filters()" [exportable]="true" (changed)="onChange($event)" (reset)="sub.resetInvoiceFilters()" (export)="onExport()" />

        @if (filtered().length === 0) {
          <div class="surface-card rounded-2xl border">
            <app-empty-state icon="file-invoice" [title]="t('invoices.emptyTitle')" [description]="t('invoices.emptyDesc')" />
          </div>
        } @else {
          <app-invoices-table [data]="pageRows()" [nameOf]="nameOf" (retry)="handleRetry($event)" (rowClick)="detail.set($event)" />
          <app-pagination [page]="safePage()" [pageCount]="pageCount()" [total]="filtered().length" [pageSize]="pageSize" (changed)="page.set($event)" />
        }
      </div>

      <app-drawer [open]="detail() !== null" (closed)="detail.set(null)" [title]="t('invoices.detail.title')">
        @if (detail(); as d) {
          <div class="space-y-6">
            <div class="text-center">
              <p class="text-sm text-muted">{{ d.number }}</p>
              <p class="mt-1 text-3xl font-bold tabular-nums text-heading">{{ formatCurrency(d.amount, lang()) }}</p>
              <div class="mt-2 flex justify-center"><app-invoice-status-pill [status]="d.status" /></div>
            </div>
            <dl class="space-y-3 rounded-xl border border-themed p-4 text-sm">
              <div class="flex items-center justify-between gap-4"><dt class="text-muted">{{ t('invoices.detail.subscriber') }}</dt><dd class="text-right font-medium text-body">{{ nameOf(d.subscriberId) }}</dd></div>
              <div class="flex items-center justify-between gap-4"><dt class="text-muted">{{ t('invoices.detail.plan') }}</dt><dd class="text-right font-medium text-body">{{ planName(d.plan) }}</dd></div>
              <div class="flex items-center justify-between gap-4"><dt class="text-muted">{{ t('invoices.detail.method') }}</dt><dd class="text-right font-medium text-body">{{ t('invoices.methods.' + d.method) }}</dd></div>
              <div class="flex items-center justify-between gap-4"><dt class="text-muted">{{ t('invoices.detail.date') }}</dt><dd class="text-right font-medium text-body">{{ formatDate(d.date, lang()) }}</dd></div>
            </dl>
            @if (d.status !== 'paga') {
              <button type="button" (click)="handleRetry(d)" class="flex w-full items-center justify-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-brand-600">
                <app-icon name="refresh-cw" [size]="16" /> {{ t('invoices.retryFull') }}
              </button>
            }
          </div>
        }
      </app-drawer>
    </ng-container>
  `,
})
export class InvoicesPageComponent {
  protected sub = inject(SubService);
  private ui = inject(UiService);
  private transloco = inject(TranslocoService);
  protected readonly lang = useLang();
  protected readonly formatCurrency = formatCurrency;
  protected readonly formatDate = formatDate;

  readonly pageSize = PAGE_SIZE;
  readonly page = signal(1);
  readonly detail = signal<Invoice | null>(null);

  readonly filters = this.sub.invoiceFilters;

  readonly nameOf = (id: string) => this.sub.subscribers().find((s) => s.id === id)?.name ?? '—';

  readonly filtered = computed(() => sortInvoicesByDateDesc(filterInvoices(this.sub.invoices(), this.filters(), this.nameOf)));
  readonly pageCount = computed(() => Math.max(1, Math.ceil(this.filtered().length / PAGE_SIZE)));
  readonly safePage = computed(() => Math.min(this.page(), this.pageCount()));
  readonly pageRows = computed(() => paginate(this.filtered(), this.safePage(), PAGE_SIZE));

  readonly totals = computed(() => {
    const invoices = this.sub.invoices();
    const paid = invoices.filter((i) => i.status === 'paga');
    const failed = invoices.filter((i) => i.status === 'falhou');
    const pending = invoices.filter((i) => i.status === 'pendente');
    const sum = (list: Invoice[]) => list.reduce((s, i) => s + i.amount, 0);
    return { paidSum: sum(paid), failed: failed.length, failedSum: sum(failed), pending: pending.length };
  });

  constructor() {
    usePageTitle('invoices.title');
  }

  onChange(patch: Partial<InvoiceFilters>) {
    this.sub.setInvoiceFilters(patch);
    this.page.set(1);
  }

  onExport() {
    this.ui.notifySuccess(this.transloco.translate('invoices.exported'));
  }

  handleRetry(inv: Invoice) {
    this.sub.retryInvoice(inv.id);
    this.ui.notifySuccess(this.transloco.translate('invoices.retrySuccess', { number: inv.number }));
    if (this.detail()?.id === inv.id) this.detail.set({ ...inv, status: 'paga' });
  }

  planName(plan: import('../../data/types').PlanTier) {
    return planById(plan).name;
  }
}
