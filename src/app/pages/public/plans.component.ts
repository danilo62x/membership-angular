import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { TranslocoModule } from '@jsverse/transloco';
import { usePageTitle } from '@app/core/page-title';
import { SubService } from '@app/core/services/sub.service';
import { CheckoutService } from '@app/core/services/checkout.service';
import { useLang } from '@app/core/use-lang';
import { formatCurrency } from '../../lib/format';
import { IconComponent } from '../../components/ui/icon-base.component';
import { PlanCardComponent } from '../../components/mb/plan-card.component';
import { PricingToggleComponent } from '../../components/mb/pricing-toggle.component';
import type { Plan, PlanTier } from '../../data/types';

// Comparison matrix rows (i18n keys) mapped to which tiers include them.
const MATRIX: { key: string; tiers: PlanTier[] }[] = [
  { key: 'contentLibrary', tiers: ['basico', 'pro', 'premium'] },
  { key: 'community', tiers: ['basico', 'pro', 'premium'] },
  { key: 'mobileAccess', tiers: ['basico', 'pro', 'premium'] },
  { key: 'liveLessons', tiers: ['pro', 'premium'] },
  { key: 'downloads', tiers: ['pro', 'premium'] },
  { key: 'certificates', tiers: ['pro', 'premium'] },
  { key: 'prioritySupport', tiers: ['pro', 'premium'] },
  { key: 'oneOnOne', tiers: ['premium'] },
  { key: 'exclusiveEvents', tiers: ['premium'] },
  { key: 'earlyAccess', tiers: ['premium'] },
  { key: 'apiAccess', tiers: ['premium'] },
];

const TIERS: PlanTier[] = ['basico', 'pro', 'premium'];

@Component({
  selector: 'app-plans-page',
  standalone: true,
  imports: [TranslocoModule, IconComponent, PlanCardComponent, PricingToggleComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8" *transloco="let t">
      <div class="mx-auto max-w-2xl text-center">
        <h1 class="text-4xl font-bold text-heading">{{ t('plans.heading') }}</h1>
        <p class="mt-4 text-muted">{{ t('plans.subheading') }}</p>
      </div>

      <div class="mt-8">
        <app-pricing-toggle [cycle]="checkout.cycle()" (changed)="checkout.setCycle($event)" />
      </div>

      <div class="mt-10 grid gap-6 lg:grid-cols-3">
        @for (p of plans(); track p.id) {
          <app-plan-card [plan]="p" [cycle]="checkout.cycle()" (select)="choose($event)" />
        }
      </div>

      <!-- Comparison table -->
      <div class="mt-16">
        <h2 class="text-center text-2xl font-bold text-heading">{{ t('plans.comparison') }}</h2>
        <div class="surface-card mt-8 overflow-hidden rounded-2xl border">
          <div class="overflow-x-auto">
            <table class="w-full text-left text-sm">
              <thead>
                <tr class="border-b border-themed">
                  <th class="px-5 py-4 font-medium text-muted">{{ t('plans.feature') }}</th>
                  @for (tier of tiers; track tier) {
                    <th class="px-5 py-4 text-center font-semibold text-heading">
                      {{ t('plans.tiers.' + tier) }}
                      <span class="block text-xs font-normal text-muted">{{ priceFor(tier) }}{{ t('plans.perMonth') }}</span>
                    </th>
                  }
                </tr>
              </thead>
              <tbody>
                @for (row of matrix; track row.key) {
                  <tr class="border-b border-themed last:border-0">
                    <td class="px-5 py-3 text-body">{{ t('plans.benefits.' + row.key) }}</td>
                    @for (tier of tiers; track tier) {
                      <td class="px-5 py-3 text-center">
                        @if (row.tiers.includes(tier)) {
                          <app-icon name="check" [size]="18" [strokeWidth]="2.5" class="mx-auto text-success-500" />
                        } @else {
                          <app-icon name="minus" [size]="16" class="mx-auto text-gray-300 dark:text-gray-600" />
                        }
                      </td>
                    }
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class PlansPageComponent {
  private sub = inject(SubService);
  private router = inject(Router);
  protected checkout = inject(CheckoutService);
  private readonly lang = useLang();

  readonly matrix = MATRIX;
  readonly tiers = TIERS;
  readonly plans = computed(() => this.sub.plans().filter((p) => p.active));

  constructor() {
    usePageTitle('plans.pageTitle');
  }

  choose(p: Plan) {
    this.checkout.selectPlan(p.id);
    this.router.navigate(['/assinar']);
  }

  priceFor(tier: PlanTier): string {
    const p = this.plans().find((x) => x.id === tier);
    if (!p) return '—';
    return formatCurrency(this.checkout.cycle() === 'annual' ? p.priceAnnual / 12 : p.priceMonthly, this.lang());
  }
}
