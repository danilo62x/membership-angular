import { ChangeDetectionStrategy, Component, Input, computed, inject } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import type { ApexOptions } from 'apexcharts';
import { formatPercent } from '../../lib/format';
import { useLang } from '@app/core/use-lang';
import { ApexChartComponent } from '../ui/apex-chart.component';
import type { SeriesPoint } from '../../data/types';

/** Churn-rate line chart over the period (lower is better). */
@Component({
  selector: 'app-churn-chart',
  standalone: true,
  imports: [ApexChartComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-apex-chart type="line" [height]="height" [series]="chartSeries()" [options]="chartOptions()" />`,
})
export class ChurnChartComponent {
  @Input({ required: true }) series!: SeriesPoint[];
  @Input() height = 280;

  private transloco = inject(TranslocoService);
  private readonly lang = useLang();

  readonly chartSeries = computed<ApexOptions['series']>(() => [
    { name: this.transloco.translate('reports.churnRate'), data: this.series.map((p) => p.value) },
  ]);

  readonly chartOptions = computed<ApexOptions>(() => {
    const l = this.lang();
    return {
      colors: ['#f04438'],
      stroke: { curve: 'smooth', width: 3 },
      markers: { size: 4, strokeWidth: 0 },
      xaxis: { categories: this.series.map((p) => p.label) },
      yaxis: { labels: { formatter: (v: number) => formatPercent(v, l) } },
      tooltip: { y: { formatter: (v: number) => formatPercent(v, l) } },
    };
  });
}
