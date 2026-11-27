import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { TranslocoModule } from '@jsverse/transloco';
import { BadgeComponent } from '../ui/badge.component';
import type { InvoiceStatus } from '../../data/types';

type Color = 'success' | 'warning' | 'error';

const MAP: Record<InvoiceStatus, { color: Color; icon: string }> = {
  paga: { color: 'success', icon: 'check' },
  pendente: { color: 'warning', icon: 'clock' },
  falhou: { color: 'error', icon: 'x' },
};

/** Status pill for an invoice / payment state. */
@Component({
  selector: 'app-invoice-status-pill',
  standalone: true,
  imports: [TranslocoModule, BadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-badge [color]="cfg.color" [icon]="cfg.icon">{{ 'invoices.statuses.' + status | transloco }}</app-badge>
  `,
})
export class InvoiceStatusPillComponent {
  @Input({ required: true }) status!: InvoiceStatus;
  get cfg() {
    return MAP[this.status];
  }
}
