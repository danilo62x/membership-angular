import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { TranslocoModule } from '@jsverse/transloco';
import type { BillingCycle } from '../../data/types';

/** Monthly / annual billing-cycle switch with a "2 months free" hint. */
@Component({
  selector: 'app-pricing-toggle',
  standalone: true,
  imports: [TranslocoModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex items-center justify-center gap-4" *transloco="let t">
      <span [class]="'text-sm font-medium ' + (cycle === 'monthly' ? 'text-heading' : 'text-muted')">
        {{ t('plans.monthly') }}
      </span>
      <button
        type="button"
        role="switch"
        [attr.aria-checked]="cycle === 'annual'"
        (click)="changed.emit(cycle === 'monthly' ? 'annual' : 'monthly')"
        [class]="
          'relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition ' +
          (cycle === 'annual' ? 'bg-brand-500' : 'bg-gray-300 dark:bg-gray-700')
        "
      >
        <span
          [class]="
            'inline-block h-5 w-5 transform rounded-full bg-white shadow-theme-xs transition ' +
            (cycle === 'annual' ? 'translate-x-6' : 'translate-x-1')
          "
        ></span>
      </button>
      <span [class]="'flex items-center gap-2 text-sm font-medium ' + (cycle === 'annual' ? 'text-heading' : 'text-muted')">
        {{ t('plans.annual') }}
        <span class="rounded-full bg-success-50 px-2 py-0.5 text-xs font-medium text-success-700 dark:bg-success-500/15 dark:text-success-500">
          {{ t('plans.save') }}
        </span>
      </span>
    </div>
  `,
})
export class PricingToggleComponent {
  @Input() cycle: BillingCycle = 'monthly';
  @Output() changed = new EventEmitter<BillingCycle>();
}
