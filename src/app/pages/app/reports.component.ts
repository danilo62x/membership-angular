import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import type { ApexOptions } from 'apexcharts';
import { usePageTitle } from '@app/core/page-title';
import { SubService } from '@app/core/services/sub.service';
import { useLang } from '@app/core/use-lang';
import {
  churnSeries,
  cohortRetention,
  dashboardMetrics,
  mrrSeries,
  newSubsSeries,
  revenueByPlan,
  subscribersByStatus,
} from '../../data/query';
import { planById } from '../../data/mock';
import { formatCurrency, formatNumber, formatPercent } from '../../lib/format';
import { PageHeaderComponent } from '../../components/app/page-header.component';
import { KpiCardComponent } from '../../components/mb/kpi-card.component';
import { ChurnChartComponent } from '../../components/mb/churn-chart.component';
import { ApexChartComponent } from '../../components/ui/apex-chart.component';

function retentionColor(pct: number): string {
  if (pct >= 90) return 'bg-brand-500 text-white';
  if (pct >= 80) return 'bg-brand-400/80 text-white';
  if (pct >= 70) return 'bg-brand-300/70 text-brand-900 dark:text-white';
  if (pct >= 60) return 'bg-brand-200/70 text-brand-900 dark:text-brand-50';
  if (pct > 0) return 'bg-brand-100 text-brand-700 dark:bg-brand-500/15 dark:text-brand-200';
  return 'bg-transparent text-transparent';
}

@Component({
  selector: 'app-reports-page',
  standalone: true,
  imports: [TranslocoModule, PageHeaderComponent, KpiCardComponent, ChurnChartComponent, ApexChartComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      <app-page-header
        [title]="t('reports.title')"
        [subtitle]="t('reports.subtitle')"
        [crumbs]="[{ label: t('appNav.dashboard'), href: '/app', icon: 'dashboard' }, { label: t('reports.title') }]"
      />

      <div class="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <app-kpi-card [title]="t('reports.kpis.arr')" [value]="formatCurrency(metrics().arr, lang())" icon="repeat" accent="brand" />
        <app-kpi-card [title]="t('reports.kpis.avgLtv')" [value]="formatCurrency(metrics().avgLtv, lang())" icon="dollar" accent="success" />
        <app-kpi-card [title]="t('reports.kpis.churn')" [value]="formatPercent(metrics().churnRate, lang())" icon="trending-down" accent="error" />
        <app-kpi-card [title]="t('reports.kpis.active')" [value]="formatNumber(metrics().activeSubscribers, lang())" icon="users" accent="info" />
      </div>

      <div class="grid gap-6 lg:grid-cols-2">
        <div class="surface-card rounded-2xl border p-6">
          <h3 class="font-semibold text-heading">{{ t('reports.mrrTitle') }}</h3>
          <p class="text-sm text-muted">{{ t('reports.mrrSubtitle') }}</p>
          <app-apex-chart type="bar" [height]="280" [series]="mrrBarSeries()" [options]="mrrBarOptions()" />
        </div>

        <div class="surface-card rounded-2xl border p-6">
          <h3 class="font-semibold text-heading">{{ t('reports.churnTitle') }}</h3>
          <p class="text-sm text-muted">{{ t('reports.churnSubtitle') }}</p>
          <div class="mt-2"><app-churn-chart [series]="churn" /></div>
        </div>

        <div class="surface-card rounded-2xl border p-6">
          <h3 class="font-semibold text-heading">{{ t('reports.newSubsTitle') }}</h3>
          <p class="text-sm text-muted">{{ t('reports.newSubsSubtitle') }}</p>
          <app-apex-chart type="area" [height]="280" [series]="newSubsSeries_()" [options]="newSubsOptions()" />
        </div>

        <div class="surface-card rounded-2xl border p-6">
          <h3 class="font-semibold text-heading">{{ t('reports.distributionTitle') }}</h3>
          <p class="text-sm text-muted">{{ t('reports.distributionSubtitle') }}</p>
          <app-apex-chart type="donut" [height]="280" [series]="distSeries()" [options]="distOptions()" />
        </div>
      </div>

      <!-- Revenue by plan table -->
      <div class="surface-card mt-6 overflow-hidden rounded-2xl border">
        <div class="border-b border-themed px-6 py-4">
          <h3 class="font-semibold text-heading">{{ t('reports.revenueByPlanTitle') }}</h3>
        </div>
        <table class="w-full text-left text-sm">
          <thead>
            <tr class="border-b border-themed text-muted">
              <th class="px-6 py-3 font-medium">{{ t('reports.plan') }}</th>
              <th class="px-6 py-3 text-right font-medium">{{ t('reports.mrr') }}</th>
              <th class="px-6 py-3 text-right font-medium">{{ t('reports.share') }}</th>
            </tr>
          </thead>
          <tbody>
            @for (r of byPlan(); track r.plan) {
              <tr class="border-b border-themed last:border-0">
                <td class="px-6 py-3 font-medium text-heading">{{ planName(r.plan) }}</td>
                <td class="px-6 py-3 text-right tabular-nums text-body">{{ formatCurrency(r.value, lang()) }}</td>
                <td class="px-6 py-3 text-right tabular-nums text-muted">{{ formatPercent((r.value / planTotal()) * 100, lang()) }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>

      <!-- Cohort retention heatmap -->
      <div class="surface-card mt-6 overflow-hidden rounded-2xl border">
        <div class="border-b border-themed px-6 py-4">
          <h3 class="font-semibold text-heading">{{ t('reports.cohortTitle') }}</h3>
          <p class="text-sm text-muted">{{ t('reports.cohortSubtitle') }}</p>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-center text-sm">
            <thead>
              <tr class="border-b border-themed text-muted">
                <th class="px-4 py-3 text-left font-medium">{{ t('reports.cohort') }}</th>
                <th class="px-4 py-3 font-medium">{{ t('reports.size') }}</th>
                @for (i of monthCols(); track i) {
                  <th class="px-4 py-3 font-medium">{{ t('reports.month', { n: i }) }}</th>
                }
              </tr>
            </thead>
            <tbody>
              @for (c of cohorts; track c.cohort) {
                <tr class="border-b border-themed last:border-0">
                  <td class="px-4 py-3 text-left font-medium text-heading">{{ c.cohort }}</td>
                  <td class="px-4 py-3 text-muted">{{ c.size }}</td>
                  @for (i of monthCols(); track i) {
                    <td class="px-2 py-2">
                      @if (c.retention[i] != null) {
                        <span [class]="'inline-flex h-9 w-full min-w-12 items-center justify-center rounded-md text-xs font-medium ' + color(c.retention[i])">
                          {{ formatPercent(c.retention[i], lang()) }}
                        </span>
                      } @else {
                        <span class="text-gray-300 dark:text-gray-700">—</span>
                      }
                    </td>
                  }
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    </ng-container>
  `,
})
export class ReportsPageComponent {
  private sub = inject(SubService);
  private transloco = inject(TranslocoService);
  protected readonly lang = useLang();
  protected readonly formatCurrency = formatCurrency;
  protected readonly formatNumber = formatNumber;
  protected readonly formatPercent = formatPercent;
  protected readonly color = retentionColor;

  readonly mrr = mrrSeries();
  readonly churn = churnSeries();
  readonly newSubs = newSubsSeries();
  readonly cohorts = cohortRetention();
  private readonly maxMonths = Math.max(...this.cohorts.map((c) => c.retention.length));

  readonly metrics = computed(() => dashboardMetrics(this.sub.subscribers(), this.sub.subscriptions()));
  readonly byPlan = computed(() => revenueByPlan(this.sub.subscriptions()));
  readonly byStatus = computed(() => subscribersByStatus(this.sub.subscribers()));
  readonly planTotal = computed(() => this.byPlan().reduce((s, x) => s + x.value, 0) || 1);
  readonly monthCols = computed(() => Array.from({ length: this.maxMonths }, (_, i) => i));

  readonly mrrBarSeries = computed<ApexOptions['series']>(() => [
    { name: this.transloco.translate('dashboard.kpis.mrr'), data: this.mrr.map((p) => p.value) },
  ]);
  readonly mrrBarOptions = computed<ApexOptions>(() => {
    const l = this.lang();
    return {
      plotOptions: { bar: { borderRadius: 4, columnWidth: '55%' } },
      xaxis: { categories: this.mrr.map((p) => p.label) },
      yaxis: { labels: { formatter: (v: number) => formatCurrency(v, l) } },
      tooltip: { y: { formatter: (v: number) => formatCurrency(v, l) } },
    };
  });

  readonly newSubsSeries_ = computed<ApexOptions['series']>(() => [
    { name: this.transloco.translate('dashboard.kpis.newThisMonth'), data: this.newSubs.map((p) => p.value) },
  ]);
  readonly newSubsOptions = computed<ApexOptions>(() => ({
    colors: ['#12b76a'],
    fill: { type: 'gradient', gradient: { opacityFrom: 0.35, opacityTo: 0 } },
    xaxis: { categories: this.newSubs.map((p) => p.label) },
  }));

  readonly distSeries = computed<ApexOptions['series']>(() => this.byStatus().map((s) => s.count));
  readonly distOptions = computed<ApexOptions>(() => ({
    labels: this.byStatus().map((s) => this.transloco.translate('subscribers.statuses.' + s.status)),
    colors: ['#12b76a', '#f79009', '#f04438', '#98a2b3'],
    legend: { position: 'bottom' },
    plotOptions: { pie: { donut: { size: '68%' } } },
  }));

  constructor() {
    usePageTitle('reports.title');
  }

  planName(plan: import('../../data/types').PlanTier) {
    return planById(plan).name;
  }
}
