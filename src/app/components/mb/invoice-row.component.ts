import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { TranslocoModule } from '@jsverse/transloco';
import { formatCurrency, formatDate } from '../../lib/format';
import { useLang } from '@app/core/use-lang';
import { IconComponent } from '../ui/icon-base.component';
import { InvoiceStatusPillComponent } from './invoice-status-pill.component';
import type { Invoice } from '../../data/types';

const METHOD_ICON: Record<Invoice['method'], string> = {
  'credit-card': 'credit-card',
  pix: 'pix',
  boleto: 'file-invoice',
};

/** A single invoice table row with method, status and a retry action. */
@Component({
  selector: 'tr[app-invoice-row]',
  standalone: true,
  imports: [TranslocoModule, IconComponent, InvoiceStatusPillComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'cursor-pointer border-b border-themed last:border-0 hover:bg-gray-50 dark:hover:bg-white/5',
    '(click)': 'rowClick.emit(invoice)',
  },
  template: `
    <ng-container *transloco="let t">
      <td class="px-5 py-3 font-medium text-heading">{{ invoice.number }}</td>
      <td class="px-5 py-3 text-body">{{ subscriberName }}</td>
      <td class="px-5 py-3">
        <span class="inline-flex items-center gap-1.5 text-muted">
          <app-icon [name]="methodIcon" [size]="15" />
          {{ t('invoices.methods.' + invoice.method) }}
        </span>
      </td>
      <td class="px-5 py-3 text-muted">{{ formatDate(invoice.date, lang()) }}</td>
      <td class="px-5 py-3">
        <app-invoice-status-pill [status]="invoice.status" />
      </td>
      <td class="px-5 py-3 text-right font-medium tabular-nums text-heading">
        {{ formatCurrency(invoice.amount, lang()) }}
      </td>
      <td class="px-5 py-3 text-right">
        @if (canRetry) {
          <button
            type="button"
            (click)="onRetry($event)"
            class="inline-flex items-center gap-1.5 rounded-lg border border-themed px-2.5 py-1.5 text-xs font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
          >
            <app-icon name="refresh-cw" [size]="13" /> {{ t('invoices.retry') }}
          </button>
        }
      </td>
    </ng-container>
  `,
})
export class InvoiceRowComponent {
  @Input({ required: true }) invoice!: Invoice;
  @Input({ required: true }) subscriberName!: string;
  @Output() retry = new EventEmitter<Invoice>();
  @Output() rowClick = new EventEmitter<Invoice>();

  protected readonly lang = useLang();
  protected readonly formatCurrency = formatCurrency;
  protected readonly formatDate = formatDate;

  get canRetry() {
    return this.invoice.status !== 'paga';
  }
  get methodIcon() {
    return METHOD_ICON[this.invoice.method];
  }

  onRetry(e: Event) {
    e.stopPropagation();
    this.retry.emit(this.invoice);
  }
}
