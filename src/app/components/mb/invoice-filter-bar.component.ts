import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslocoModule } from '@jsverse/transloco';
import { EMPTY_INVOICE_FILTERS, type InvoiceFilters } from '../../data/query';
import { IconComponent } from '../ui/icon-base.component';
import type { InvoiceStatus } from '../../data/types';

const STATUSES: InvoiceStatus[] = ['paga', 'pendente', 'falhou'];
const SELECT_CLASS = 'h-10 rounded-lg border border-themed bg-transparent px-3 text-sm text-body focus-ring';

@Component({
  selector: 'app-invoice-filter-bar',
  standalone: true,
  imports: [FormsModule, TranslocoModule, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="surface-card rounded-2xl border p-4" *transloco="let t">
      <div class="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div class="relative flex-1">
          <span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">
            <app-icon name="search" [size]="16" />
          </span>
          <input
            [ngModel]="filters.query"
            (ngModelChange)="changed.emit({ query: $event })"
            [placeholder]="t('invoices.searchPlaceholder')"
            class="focus-ring h-10 w-full rounded-lg border border-themed bg-transparent pl-9 pr-3 text-sm text-body"
          />
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <select
            [class]="selectClass"
            [ngModel]="filters.status"
            (ngModelChange)="changed.emit({ status: $event })"
          >
            <option value="">{{ t('invoices.filters.allStatuses') }}</option>
            @for (s of statuses; track s) {
              <option [value]="s">{{ t('invoices.statuses.' + s) }}</option>
            }
          </select>

          <select
            [class]="selectClass"
            [ngModel]="filters.period"
            (ngModelChange)="changed.emit({ period: $event })"
          >
            <option value="all">{{ t('invoices.filters.allPeriods') }}</option>
            <option value="30d">{{ t('invoices.filters.last30') }}</option>
            <option value="90d">{{ t('invoices.filters.last90') }}</option>
            <option value="12m">{{ t('invoices.filters.last12m') }}</option>
          </select>

          @if (hasFilters) {
            <button
              type="button"
              (click)="reset.emit()"
              class="flex h-10 items-center gap-1.5 rounded-lg border border-themed px-3 text-sm text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              <app-icon name="x" [size]="15" /> {{ t('common.clear') }}
            </button>
          }

          @if (exportable) {
            <button
              type="button"
              (click)="export.emit()"
              class="flex h-10 items-center gap-1.5 rounded-lg border border-themed px-3 text-sm text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              <app-icon name="download" [size]="15" /> {{ t('common.export') }}
            </button>
          }
        </div>
      </div>
    </div>
  `,
})
export class InvoiceFilterBarComponent {
  @Input({ required: true }) filters!: InvoiceFilters;
  @Input() exportable = false;
  @Output() changed = new EventEmitter<Partial<InvoiceFilters>>();
  @Output() reset = new EventEmitter<void>();
  @Output('export') export = new EventEmitter<void>();

  readonly statuses = STATUSES;
  readonly selectClass = SELECT_CLASS;

  get hasFilters() {
    return JSON.stringify(this.filters) !== JSON.stringify(EMPTY_INVOICE_FILTERS);
  }
}
