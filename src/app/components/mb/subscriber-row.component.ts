import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { TranslocoModule } from '@jsverse/transloco';
import { formatCurrency, formatDate } from '../../lib/format';
import { useLang } from '@app/core/use-lang';
import { planById } from '../../data/mock';
import { AvatarComponent } from '../ui/avatar.component';
import { StatusPillComponent } from './status-pill.component';
import type { Subscriber } from '../../data/types';

/** A single subscriber table row (used inside SubscribersTable). */
@Component({
  selector: 'tr[app-subscriber-row]',
  standalone: true,
  imports: [TranslocoModule, AvatarComponent, StatusPillComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'cursor-pointer border-b border-themed last:border-0 hover:bg-gray-50 dark:hover:bg-white/5',
    '(click)': 'rowClick.emit(subscriber)',
  },
  template: `
    <ng-container *transloco="let t">
      <td class="px-5 py-3">
        <div class="flex items-center gap-3">
          <app-avatar [name]="subscriber.name" [src]="subscriber.avatar" size="sm" />
          <div>
            <p class="font-medium text-heading">{{ subscriber.name }}</p>
            <p class="text-xs text-muted">{{ subscriber.email }}</p>
          </div>
        </div>
      </td>
      <td class="px-5 py-3">
        <span class="rounded-md bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-700 dark:bg-gray-800 dark:text-gray-300">
          {{ plan.name }} · {{ t('plans.cycles.' + subscriber.cycle) }}
        </span>
      </td>
      <td class="px-5 py-3">
        <app-status-pill [status]="subscriber.status" />
      </td>
      <td class="px-5 py-3 text-muted">{{ formatDate(subscriber.nextCharge, lang()) }}</td>
      <td class="px-5 py-3 text-right font-medium tabular-nums text-heading">
        {{ formatCurrency(subscriber.ltv, lang()) }}
      </td>
    </ng-container>
  `,
})
export class SubscriberRowComponent {
  @Input({ required: true }) subscriber!: Subscriber;
  @Output() rowClick = new EventEmitter<Subscriber>();

  protected readonly lang = useLang();
  protected readonly formatCurrency = formatCurrency;
  protected readonly formatDate = formatDate;

  get plan() {
    return planById(this.subscriber.plan);
  }
}
