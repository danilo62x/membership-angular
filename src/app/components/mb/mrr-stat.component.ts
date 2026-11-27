import { ChangeDetectionStrategy, Component, Input, computed, inject } from '@angular/core';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import type { ApexOptions } from 'apexcharts';
import { formatCurrency, formatPercent } from '../../lib/format';
import { useLang } from '@app/core/use-lang';
import { IconComponent } from '../ui/icon-base.component';
import { ApexChartComponent } from '../ui/apex-chart.component';
import type { SeriesPoint } from '../../data/types';

/** Big headline MRR metric with trend chip and inline sparkline-style area. */
@Component({
  selector: 'app-mrr-stat',
  standalone: true,
  imports: [TranslocoModule, IconComponent, ApexChartComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="surface-card rounded-2xl border p-6 shadow-theme-sm" *transloco="let t">
      <div class="flex items-start justify-between">
        <div>
          <p class="text-sm text-muted">{{ t('dashboard.kpis.mrr') }}</p>
          <h3 class="mt-1 text-3xl font-bold tabular-nums text-heading">{{ formatCurrency(value, lang()) }}</h3>
          <div class="mt-2 flex items-center gap-2">
            <span
              [class]="
                'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ' +
                (up
                  ? 'bg-success-50 text-success-600 dark:bg-success-500/15 dark:text-success-500'
                  : 'bg-error-50 text-error-600 dark:bg-error-500/15 dark:text-error-500')
              "
            >
              <app-icon [name]="up ? 'trending-up' : 'trending-down'" [size]="12" [strokeWidth]="2.4" />
              {{ formatPercent(trend, lang(), true) }}
            </span>
            <span class="text-xs text-muted">{{ t('dashboard.vsLastMonth') }}</span>
          </div>
        </div>
        <span class="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-500 dark:bg-brand-500/15">
          <app-icon name="repeat" [size]="20" />
        </span>
      </div>

      <div class="mt-2 -mb-2">
        <app-apex-chart type="area" [height]="90" [series]="chartSeries()" [options]="chartOptions()" />
      </div>
    </div>
  `,
})
export class MrrStatComponent {
  @Input({ required: true }) value!: number;
  @Input({ required: true }) trend!: number;
  @Input({ required: true }) series!: SeriesPoint[];

  private transloco = inject(TranslocoService);
  protected readonly lang = useLang();
  protected readonly formatCurrency = formatCurrency;
  protected readonly formatPercent = formatPercent;

  get up() {
    return this.trend >= 0;
  }

  readonly chartSeries = computed<ApexOptions['series']>(() => [
    { name: this.transloco.translate('dashboard.kpis.mrr'), data: this.series.map((p) => p.value) },
  ]);

  readonly chartOptions = computed<ApexOptions>(() => {
    const l = this.lang();
    return {
      chart: { sparkline: { enabled: true } },
      stroke: { curve: 'smooth', width: 2 },
      fill: { type: 'gradient', gradient: { opacityFrom: 0.4, opacityTo: 0 } },
      tooltip: { y: { formatter: (v: number) => formatCurrency(v, l) } },
      xaxis: { categories: this.series.map((p) => p.label) },
    };
  });
}
