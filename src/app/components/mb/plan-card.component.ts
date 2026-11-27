import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { TranslocoModule } from '@jsverse/transloco';
import { formatCurrency } from '../../lib/format';
import { useLang } from '@app/core/use-lang';
import { IconComponent } from '../ui/icon-base.component';
import type { BillingCycle, Plan } from '../../data/types';

const ACCENT_ICON: Record<Plan['accent'], string> = {
  brand: 'star',
  success: 'crown',
  warning: 'gift',
};

/** Public pricing card with monthly/annual price and benefit checklist. */
@Component({
  selector: 'app-plan-card',
  standalone: true,
  imports: [TranslocoModule, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      *transloco="let t"
      [class]="
        'surface-card relative flex flex-col rounded-2xl border p-6 transition ' +
        (plan.popular ? 'border-brand-500 shadow-theme-lg ring-1 ring-brand-500 ' : '') +
        (selected ? 'ring-2 ring-brand-500' : '')
      "
    >
      @if (plan.popular) {
        <span class="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-brand-500 px-3 py-1 text-xs font-medium text-white">
          {{ t('plans.mostPopular') }}
        </span>
      }

      <div class="flex items-center gap-2.5">
        <span class="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-500 dark:bg-brand-500/15">
          <app-icon [name]="accentIcon" [size]="20" />
        </span>
        <div>
          <h3 class="text-lg font-semibold text-heading">{{ plan.name }}</h3>
          <p class="text-xs text-muted">{{ t('plans.tagline.' + plan.id) }}</p>
        </div>
      </div>

      <div class="mt-5 flex items-baseline gap-1">
        <span class="text-3xl font-bold text-heading">{{ formatCurrency(price, lang()) }}</span>
        <span class="text-sm text-muted">{{ t('plans.perMonth') }}</span>
      </div>
      <p class="mt-1 text-xs text-muted">
        @if (cycle === 'annual') {
          {{ t('plans.billedAnnually', { total: formatCurrency(plan.priceAnnual, lang()) }) }}
        } @else {
          {{ t('plans.billedMonthly') }}
        }
      </p>

      <button
        type="button"
        (click)="select.emit(plan)"
        [class]="
          'mt-6 flex h-11 w-full items-center justify-center rounded-lg text-sm font-medium transition ' +
          (plan.popular
            ? 'bg-brand-500 text-white hover:bg-brand-600'
            : 'border border-themed text-body hover:bg-gray-50 dark:hover:bg-gray-800')
        "
      >
        {{ ctaLabel ?? t('plans.choose') }}
      </button>

      <ul class="mt-6 space-y-3">
        @for (bk of plan.benefitKeys; track bk) {
          <li class="flex items-start gap-2.5 text-sm text-body">
            <app-icon name="check" [size]="16" [strokeWidth]="2.5" class="mt-0.5 text-success-500" />
            {{ t('plans.benefits.' + bk) }}
          </li>
        }
      </ul>
    </div>
  `,
})
export class PlanCardComponent {
  @Input({ required: true }) plan!: Plan;
  @Input() cycle: BillingCycle = 'monthly';
  /** mark as the visitor's currently selected plan */
  @Input() selected = false;
  @Input() ctaLabel?: string;
  @Output() select = new EventEmitter<Plan>();

  protected readonly lang = useLang();
  protected readonly formatCurrency = formatCurrency;

  get price() {
    return this.cycle === 'annual' ? this.plan.priceAnnual / 12 : this.plan.priceMonthly;
  }
  get accentIcon() {
    return ACCENT_ICON[this.plan.accent];
  }
}
