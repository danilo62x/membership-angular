import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { usePageTitle } from '@app/core/page-title';
import { SubService } from '@app/core/services/sub.service';
import { UiService } from '@app/core/services/ui.service';
import { useLang } from '@app/core/use-lang';
import {
  filterSubscribers,
  invoicesForSubscriber,
  paginate,
  sortSubscribersByNextCharge,
  subscriptionForSubscriber,
  type SubscriberFilters,
} from '../../data/query';
import { planById } from '../../data/mock';
import { formatCurrency, formatDate } from '../../lib/format';
import { PageHeaderComponent } from '../../components/app/page-header.component';
import { SubscriberFilterBarComponent } from '../../components/mb/subscriber-filter-bar.component';
import { SubscribersTableComponent } from '../../components/mb/subscribers-table.component';
import { StatusPillComponent } from '../../components/mb/status-pill.component';
import { InvoiceStatusPillComponent } from '../../components/mb/invoice-status-pill.component';
import { PaginationComponent } from '../../components/ui/pagination.component';
import { DrawerComponent } from '../../components/ui/drawer.component';
import { AvatarComponent } from '../../components/ui/avatar.component';
import { EmptyStateComponent } from '../../components/ui/empty-state.component';
import { IconComponent } from '../../components/ui/icon-base.component';
import type { Subscriber, SubscriberStatus } from '../../data/types';

const PAGE_SIZE = 8;

@Component({
  selector: 'app-subscribers-page',
  standalone: true,
  imports: [
    TranslocoModule, PageHeaderComponent, SubscriberFilterBarComponent, SubscribersTableComponent,
    StatusPillComponent, InvoiceStatusPillComponent, PaginationComponent, DrawerComponent,
    AvatarComponent, EmptyStateComponent, IconComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      <app-page-header
        [title]="t('subscribers.title')"
        [subtitle]="t('subscribers.subtitle')"
        [crumbs]="[{ label: t('appNav.dashboard'), href: '/app', icon: 'dashboard' }, { label: t('subscribers.title') }]"
      />

      <div class="space-y-4">
        <app-subscriber-filter-bar [filters]="filters()" (changed)="onChange($event)" (reset)="sub.resetSubscriberFilters()" />

        @if (filtered().length === 0) {
          <div class="surface-card rounded-2xl border">
            <app-empty-state icon="users" [title]="t('subscribers.emptyTitle')" [description]="t('subscribers.emptyDesc')" />
          </div>
        } @else {
          <app-subscribers-table [data]="pageRows()" (rowClick)="detail.set($event)" />
          <app-pagination [page]="safePage()" [pageCount]="pageCount()" [total]="filtered().length" [pageSize]="pageSize" (changed)="page.set($event)" />
        }
      </div>

      <app-drawer [open]="current() !== null" (closed)="detail.set(null)" [title]="t('subscribers.detail.title')" width="max-w-lg">
        @if (current(); as c) {
          <div class="space-y-6">
            <div class="flex items-center gap-4">
              <app-avatar [name]="c.name" size="lg" />
              <div>
                <p class="text-lg font-semibold text-heading">{{ c.name }}</p>
                <p class="text-sm text-muted">{{ c.email }}</p>
                <div class="mt-2"><app-status-pill [status]="c.status" /></div>
              </div>
            </div>

            <div class="rounded-xl border border-themed p-4">
              <h4 class="mb-3 text-sm font-semibold text-heading">{{ t('subscribers.detail.subscription') }}</h4>
              <dl class="space-y-2 text-sm">
                <div class="flex items-center justify-between gap-4"><dt class="text-muted">{{ t('subscribers.detail.plan') }}</dt><dd class="text-right font-medium text-body">{{ planName(c.plan) }} · {{ t('plans.cycles.' + c.cycle) }}</dd></div>
                <div class="flex items-center justify-between gap-4"><dt class="text-muted">{{ t('subscribers.detail.mrr') }}</dt><dd class="text-right font-medium text-body">{{ formatCurrency(subscription()?.mrr ?? 0, lang()) }}</dd></div>
                <div class="flex items-center justify-between gap-4"><dt class="text-muted">{{ t('subscribers.detail.started') }}</dt><dd class="text-right font-medium text-body">{{ formatDate(c.startedAt, lang()) }}</dd></div>
                <div class="flex items-center justify-between gap-4"><dt class="text-muted">{{ t('subscribers.detail.nextCharge') }}</dt><dd class="text-right font-medium text-body">{{ formatDate(c.nextCharge, lang()) }}</dd></div>
                <div class="flex items-center justify-between gap-4"><dt class="text-muted">{{ t('subscribers.detail.ltv') }}</dt><dd class="text-right font-medium text-body">{{ formatCurrency(c.ltv, lang()) }}</dd></div>
              </dl>
            </div>

            <div class="rounded-xl border border-themed p-4">
              <h4 class="mb-3 text-sm font-semibold text-heading">{{ t('subscribers.detail.invoices') }}</h4>
              <ul class="space-y-2">
                @if (subInvoices().length === 0) { <li class="text-sm text-muted">{{ t('subscribers.detail.noInvoices') }}</li> }
                @for (inv of subInvoices(); track inv.id) {
                  <li class="flex items-center justify-between gap-3 text-sm">
                    <div>
                      <p class="font-medium text-heading">{{ inv.number }}</p>
                      <p class="text-xs text-muted">{{ formatDate(inv.date, lang()) }}</p>
                    </div>
                    <div class="flex items-center gap-3">
                      <span class="tabular-nums text-body">{{ formatCurrency(inv.amount, lang()) }}</span>
                      <app-invoice-status-pill [status]="inv.status" />
                    </div>
                  </li>
                }
              </ul>
            </div>

            <div class="flex flex-wrap gap-2">
              @if (c.status !== 'ativo') {
                <button type="button" (click)="changeStatus('ativo')" class="flex items-center gap-1.5 rounded-lg bg-success-500 px-3 py-2 text-sm font-medium text-white transition hover:bg-success-600">
                  <app-icon name="check" [size]="15" /> {{ t('subscribers.actions.activate') }}
                </button>
              }
              @if (c.status !== 'cancelado') {
                <button type="button" (click)="changeStatus('cancelado')" class="flex items-center gap-1.5 rounded-lg border border-themed px-3 py-2 text-sm font-medium text-error-600 transition hover:bg-error-50 dark:hover:bg-error-500/10">
                  <app-icon name="x" [size]="15" /> {{ t('subscribers.actions.cancel') }}
                </button>
              }
            </div>
          </div>
        }
      </app-drawer>
    </ng-container>
  `,
})
export class SubscribersPageComponent {
  protected sub = inject(SubService);
  private ui = inject(UiService);
  private transloco = inject(TranslocoService);
  protected readonly lang = useLang();
  protected readonly formatCurrency = formatCurrency;
  protected readonly formatDate = formatDate;

  readonly pageSize = PAGE_SIZE;
  readonly page = signal(1);
  readonly detail = signal<Subscriber | null>(null);

  readonly filters = this.sub.subscriberFilters;

  readonly filtered = computed(() => sortSubscribersByNextCharge(filterSubscribers(this.sub.subscribers(), this.filters())));
  readonly pageCount = computed(() => Math.max(1, Math.ceil(this.filtered().length / PAGE_SIZE)));
  readonly safePage = computed(() => Math.min(this.page(), this.pageCount()));
  readonly pageRows = computed(() => paginate(this.filtered(), this.safePage(), PAGE_SIZE));

  // keep the open drawer's data fresh after a status change
  readonly current = computed(() => {
    const d = this.detail();
    return d ? this.sub.subscribers().find((s) => s.id === d.id) ?? null : null;
  });
  readonly subscription = computed(() => {
    const c = this.current();
    return c ? subscriptionForSubscriber(this.sub.subscriptions(), c.id) : undefined;
  });
  readonly subInvoices = computed(() => {
    const c = this.current();
    return c ? invoicesForSubscriber(this.sub.invoices(), c.id) : [];
  });

  constructor() {
    usePageTitle('subscribers.title');
  }

  onChange(patch: Partial<SubscriberFilters>) {
    this.sub.setSubscriberFilters(patch);
    this.page.set(1);
  }

  changeStatus(status: SubscriberStatus) {
    const c = this.current();
    if (!c) return;
    this.sub.setSubscriberStatus(c.id, status);
    this.ui.notifySuccess(this.transloco.translate('subscribers.statusChanged', { status: this.transloco.translate('subscribers.statuses.' + status) }));
  }

  planName(plan: import('../../data/types').PlanTier) {
    return planById(plan).name;
  }
}
