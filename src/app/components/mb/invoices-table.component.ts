import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { TranslocoModule } from '@jsverse/transloco';
import { InvoiceRowComponent } from './invoice-row.component';
import type { Invoice } from '../../data/types';

/** Invoices table (header + InvoiceRow body). */
@Component({
  selector: 'app-invoices-table',
  standalone: true,
  imports: [TranslocoModule, InvoiceRowComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="surface-card overflow-hidden rounded-2xl border" *transloco="let t">
      <div class="overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead>
            <tr class="border-b border-themed text-muted">
              <th class="px-5 py-3 font-medium">{{ t('invoices.columns.number') }}</th>
              <th class="px-5 py-3 font-medium">{{ t('invoices.columns.subscriber') }}</th>
              <th class="px-5 py-3 font-medium">{{ t('invoices.columns.method') }}</th>
              <th class="px-5 py-3 font-medium">{{ t('invoices.columns.date') }}</th>
              <th class="px-5 py-3 font-medium">{{ t('invoices.columns.status') }}</th>
              <th class="px-5 py-3 text-right font-medium">{{ t('invoices.columns.amount') }}</th>
              <th class="px-5 py-3 text-right font-medium">{{ t('invoices.columns.actions') }}</th>
            </tr>
          </thead>
          <tbody>
            @if (data.length === 0) {
              <tr>
                <td colspan="7" class="px-5 py-10 text-center text-muted">{{ t('common.noResults') }}</td>
              </tr>
            }
            @for (inv of data; track inv.id) {
              <tr
                app-invoice-row
                [invoice]="inv"
                [subscriberName]="nameOf(inv.subscriberId)"
                (retry)="retry.emit($event)"
                (rowClick)="rowClick.emit($event)"
              ></tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  `,
})
export class InvoicesTableComponent {
  @Input() data: Invoice[] = [];
  @Input({ required: true }) nameOf!: (subscriberId: string) => string;
  @Output() retry = new EventEmitter<Invoice>();
  @Output() rowClick = new EventEmitter<Invoice>();
}
