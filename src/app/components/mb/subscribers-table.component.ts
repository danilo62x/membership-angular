import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { TranslocoModule } from '@jsverse/transloco';
import { SubscriberRowComponent } from './subscriber-row.component';
import type { Subscriber } from '../../data/types';

/** Subscribers table (header + SubscriberRow body). */
@Component({
  selector: 'app-subscribers-table',
  standalone: true,
  imports: [TranslocoModule, SubscriberRowComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="surface-card overflow-hidden rounded-2xl border" *transloco="let t">
      <div class="overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead>
            <tr class="border-b border-themed text-muted">
              <th class="px-5 py-3 font-medium">{{ t('subscribers.columns.subscriber') }}</th>
              <th class="px-5 py-3 font-medium">{{ t('subscribers.columns.plan') }}</th>
              <th class="px-5 py-3 font-medium">{{ t('subscribers.columns.status') }}</th>
              <th class="px-5 py-3 font-medium">{{ t('subscribers.columns.nextCharge') }}</th>
              <th class="px-5 py-3 text-right font-medium">{{ t('subscribers.columns.ltv') }}</th>
            </tr>
          </thead>
          <tbody>
            @if (data.length === 0) {
              <tr>
                <td colspan="5" class="px-5 py-10 text-center text-muted">{{ t('common.noResults') }}</td>
              </tr>
            }
            @for (s of data; track s.id) {
              <tr app-subscriber-row [subscriber]="s" (rowClick)="rowClick.emit($event)"></tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  `,
})
export class SubscribersTableComponent {
  @Input() data: Subscriber[] = [];
  @Output() rowClick = new EventEmitter<Subscriber>();
}
