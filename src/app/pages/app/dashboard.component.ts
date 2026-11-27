import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import type { ApexOptions } from 'apexcharts';
import { usePageTitle } from '@app/core/page-title';
import { SubService } from '@app/core/services/sub.service';
import { useLang } from '@app/core/use-lang';
import {
  churnSeries,
  dashboardMetrics,
  mrrSeries,
  revenueByPlan,
  sortSubscribersByNextCharge,
} from '../../data/query';
import { planById } from '../../data/mock';
import { formatCurrency, formatDate, formatNumber, formatPercent } from '../../lib/format';
import { PageHeaderComponent } from '../../components/app/page-header.component';
import { KpiCardComponent } from '../../components/mb/kpi-card.component';
import { MrrStatComponent } from '../../components/mb/mrr-stat.component';
import { ChurnChartComponent } from '../../components/mb/churn-chart.component';
import { ApexChartComponent } from '../../components/ui/apex-chart.component';
import { AvatarComponent } from '../../components/ui/avatar.component';
import { StatusPillComponent } from '../../components/mb/status-pill.component';
import { IconComponent } from '../../components/ui/icon-base.component';

@Component({
  selector: 'app-dashboard-page',
  standalone: true,
  imports: [
    RouterLink, TranslocoModule, PageHeaderComponent, KpiCardComponent, MrrStatComponent,
    ChurnChartComponent, ApexChartComponent, AvatarComponent, StatusPillComponent, IconComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      <app-page-header
        [title]="t('dashboard.title')"
        [subtitle]="t('dashboard.subtitle')"
        [crumbs]="[{ label: t('appNav.dashboard'), icon: 'dashboard' }]"
      />

      <!-- KPIs -->
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div class="sm:col-span-2 xl:col-span-1 xl:row-span-1">
          <app-mrr-stat [value]="metrics().mrr" [trend]="metrics().mrrTrend" [series]="mrr" />
        </div>
        <app-kpi-card
          [title]="t('dashboard.kpis.activeSubscribers')"
          [value]="formatNumber(metrics().activeSubscribers, lang())"
          icon="users"
          accent="success"
          trend="up"
          [trendValue]="formatPercent(metrics().activeTrend, lang(), true)"
          [hint]="t('dashboard.kpis.trialsHint', { count: metrics().trials })"
        />
        <app-kpi-card
          [title]="t('dashboard.kpis.churn')"
          [value]="formatPercent(metrics().churnRate, lang())"
          icon="trending-down"
          [accent]="metrics().churnTrend <= 0 ? 'success' : 'error'"
          [trend]="metrics().churnTrend <= 0 ? 'up' : 'down'"
          [trendValue]="formatPercent(metrics().churnTrend, lang(), true)"
          [hint]="t('dashboard.kpis.churnHint')"
        />
        <app-kpi-card
          [title]="t('dashboard.kpis.newThisMonth')"
          [value]="formatNumber(metrics().newThisMonth, lang())"
          icon="gift"
          accent="brand"
          [hint]="t('dashboard.kpis.arrHint', { arr: formatCurrency(metrics().arr, lang()) })"
        />
      </div>

      <!-- Charts -->
      <div class="mt-6 grid gap-6 lg:grid-cols-3">
        <div class="surface-card rounded-2xl border p-6 lg:col-span-2">
          <div class="mb-4 flex items-center justify-between">
            <div>
              <h3 class="font-semibold text-heading">{{ t('dashboard.mrrChart.title') }}</h3>
              <p class="text-sm text-muted">{{ t('dashboard.mrrChart.subtitle') }}</p>
            </div>
          </div>
          <app-apex-chart type="area" [height]="300" [series]="mrrChartSeries()" [options]="mrrChartOptions()" />
        </div>

        <div class="surface-card rounded-2xl border p-6">
          <h3 class="font-semibold text-heading">{{ t('dashboard.revenueByPlan.title') }}</h3>
          <p class="text-sm text-muted">{{ t('dashboard.revenueByPlan.subtitle') }}</p>
          <app-apex-chart type="donut" [height]="300" [series]="donutSeries()" [options]="donutOptions()" />
        </div>
      </div>

      <!-- Churn + lists -->
      <div class="mt-6 grid gap-6 lg:grid-cols-3">
        <div class="surface-card rounded-2xl border p-6">
          <h3 class="font-semibold text-heading">{{ t('dashboard.churnChart.title') }}</h3>
          <p class="text-sm text-muted">{{ t('dashboard.churnChart.subtitle') }}</p>
          <div class="mt-2"><app-churn-chart [series]="churn" [height]="240" /></div>
        </div>

        <div class="surface-card rounded-2xl border p-6">
          <div class="mb-4 flex items-center justify-between">
            <h3 class="font-semibold text-heading">{{ t('dashboard.recent.title') }}</h3>
            <a routerLink="/app/assinantes" class="text-sm font-medium text-brand-600 hover:text-brand-700 dark:text-brand-400">{{ t('common.viewAll') }}</a>
          </div>
          <ul class="space-y-4">
            @for (s of recent(); track s.id) {
              <li class="flex items-center gap-3">
                <app-avatar [name]="s.name" size="sm" />
                <div class="min-w-0 flex-1">
                  <p class="truncate text-sm font-medium text-heading">{{ s.name }}</p>
                  <p class="truncate text-xs text-muted">{{ planName(s.plan) }}</p>
                </div>
                <app-status-pill [status]="s.status" />
              </li>
            }
          </ul>
        </div>

        <div class="surface-card rounded-2xl border p-6">
          <div class="mb-4 flex items-center justify-between">
            <h3 class="font-semibold text-heading">{{ t('dashboard.upcoming.title') }}</h3>
            <a routerLink="/app/faturas" class="text-sm font-medium text-brand-600 hover:text-brand-700 dark:text-brand-400">{{ t('common.viewAll') }}</a>
          </div>
          <ul class="space-y-4">
            @for (s of upcoming(); track s.id) {
              <li class="flex items-center gap-3">
                <span class="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand-500 dark:bg-brand-500/15">
                  <app-icon name="credit-card" [size]="16" />
                </span>
                <div class="min-w-0 flex-1">
                  <p class="truncate text-sm font-medium text-heading">{{ s.name }}</p>
                  <p class="truncate text-xs text-muted">{{ formatDate(s.nextCharge, lang()) }}</p>
                </div>
                <span class="text-sm font-medium tabular-nums text-heading">{{ chargeAmount(s) }}</span>
              </li>
            }
          </ul>
        </div>
      </div>
    </ng-container>
  `,
})
export class DashboardPageComponent {
  private sub = inject(SubService);
  private transloco = inject(TranslocoService);
  protected readonly lang = useLang();
  protected readonly formatCurrency = formatCurrency;
  protected readonly formatDate = formatDate;
  protected readonly formatNumber = formatNumber;
  protected readonly formatPercent = formatPercent;

  readonly mrr = mrrSeries();
  readonly churn = churnSeries();

  readonly metrics = computed(() => dashboardMetrics(this.sub.subscribers(), this.sub.subscriptions()));
  readonly byPlan = computed(() => revenueByPlan(this.sub.subscriptions()));

  readonly recent = computed(() =>
    [...this.sub.subscribers()].sort((a, b) => +new Date(b.startedAt) - +new Date(a.startedAt)).slice(0, 5)
  );
  readonly upcoming = computed(() =>
    sortSubscribersByNextCharge(this.sub.subscribers().filter((s) => s.status === 'ativo' || s.status === 'trial')).slice(0, 5)
  );

  readonly mrrChartSeries = computed<ApexOptions['series']>(() => [
    { name: this.transloco.translate('dashboard.kpis.mrr'), data: this.mrr.map((p) => p.value) },
  ]);
  readonly mrrChartOptions = computed<ApexOptions>(() => {
    const l = this.lang();
    return {
      fill: { type: 'gradient', gradient: { opacityFrom: 0.35, opacityTo: 0 } },
      xaxis: { categories: this.mrr.map((p) => p.label) },
      yaxis: { labels: { formatter: (v: number) => formatCurrency(v, l) } },
      tooltip: { y: { formatter: (v: number) => formatCurrency(v, l) } },
    };
  });

  readonly donutSeries = computed<ApexOptions['series']>(() => this.byPlan().map((r) => r.value));
  readonly donutOptions = computed<ApexOptions>(() => {
    const l = this.lang();
    return {
      labels: this.byPlan().map((r) => planById(r.plan).name),
      colors: ['#465fff', '#12b76a', '#f79009'],
      legend: { position: 'bottom' },
      tooltip: { y: { formatter: (v: number) => formatCurrency(v, l) } },
      plotOptions: { pie: { donut: { size: '68%' } } },
    };
  });

  constructor() {
    usePageTitle('dashboard.title');
  }

  planName(plan: import('../../data/types').PlanTier) {
    return planById(plan).name;
  }

  chargeAmount(s: import('../../data/types').Subscriber) {
    const p = planById(s.plan);
    return formatCurrency(s.cycle === 'annual' ? p.priceAnnual : p.priceMonthly, this.lang());
  }
}
