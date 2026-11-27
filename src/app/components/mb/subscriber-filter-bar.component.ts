import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslocoModule } from '@jsverse/transloco';
import { EMPTY_SUBSCRIBER_FILTERS, type SubscriberFilters } from '../../data/query';
import { IconComponent } from '../ui/icon-base.component';
import type { PlanTier, SubscriberStatus } from '../../data/types';

const PLANS: PlanTier[] = ['basico', 'pro', 'premium'];
const STATUSES: SubscriberStatus[] = ['ativo', 'trial', 'inadimplente', 'cancelado'];
const SELECT_CLASS = 'h-10 rounded-lg border border-themed bg-transparent px-3 text-sm text-body focus-ring';

@Component({
  selector: 'app-subscriber-filter-bar',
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
            [placeholder]="t('subscribers.searchPlaceholder')"
            class="focus-ring h-10 w-full rounded-lg border border-themed bg-transparent pl-9 pr-3 text-sm text-body"
          />
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <select
            [class]="selectClass"
            [ngModel]="filters.plan"
            (ngModelChange)="changed.emit({ plan: $event })"
          >
            <option value="">{{ t('subscribers.filters.allPlans') }}</option>
            @for (p of plans; track p) {
              <option [value]="p">{{ t('plans.tiers.' + p) }}</option>
            }
          </select>

          <select
            [class]="selectClass"
            [ngModel]="filters.status"
            (ngModelChange)="changed.emit({ status: $event })"
          >
            <option value="">{{ t('subscribers.filters.allStatuses') }}</option>
            @for (s of statuses; track s) {
              <option [value]="s">{{ t('subscribers.statuses.' + s) }}</option>
            }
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
        </div>
      </div>
    </div>
  `,
})
export class SubscriberFilterBarComponent {
  @Input({ required: true }) filters!: SubscriberFilters;
  @Output() changed = new EventEmitter<Partial<SubscriberFilters>>();
  @Output() reset = new EventEmitter<void>();

  readonly plans = PLANS;
  readonly statuses = STATUSES;
  readonly selectClass = SELECT_CLASS;

  get hasFilters() {
    return JSON.stringify(this.filters) !== JSON.stringify(EMPTY_SUBSCRIBER_FILTERS);
  }
}
