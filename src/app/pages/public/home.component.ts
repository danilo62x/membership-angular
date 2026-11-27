import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslocoModule } from '@jsverse/transloco';
import { usePageTitle } from '@app/core/page-title';
import { SubService } from '@app/core/services/sub.service';
import { CheckoutService } from '@app/core/services/checkout.service';
import { IconComponent } from '../../components/ui/icon-base.component';
import { PlanCardComponent } from '../../components/mb/plan-card.component';
import { PricingToggleComponent } from '../../components/mb/pricing-toggle.component';
import type { Plan } from '../../data/types';

const BENEFITS = [
  { icon: 'layers', key: 'library' },
  { icon: 'repeat', key: 'recurring' },
  { icon: 'crown', key: 'exclusive' },
  { icon: 'users', key: 'community' },
  { icon: 'shield-check', key: 'cancel' },
  { icon: 'trending-up', key: 'updates' },
];

const STATS = [
  { value: '12k+', key: 'members' },
  { value: '320+', key: 'contents' },
  { value: '4.9', key: 'rating' },
  { value: '96%', key: 'retention' },
];

const TESTIMONIALS = ['t1', 't2', 't3'];
const FAQS = ['q1', 'q2', 'q3', 'q4'];

@Component({
  selector: 'app-home-page',
  standalone: true,
  imports: [RouterLink, TranslocoModule, IconComponent, PlanCardComponent, PricingToggleComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      <!-- Hero -->
      <section class="relative overflow-hidden">
        <div class="absolute inset-0 -z-10">
          <div class="absolute -top-40 left-1/2 h-[480px] w-[680px] -translate-x-1/2 rounded-full bg-brand-200/40 blur-3xl dark:bg-brand-500/10"></div>
        </div>
        <div class="mx-auto max-w-7xl px-4 pt-20 pb-16 text-center sm:px-6 lg:px-8">
          <span class="inline-flex items-center gap-2 rounded-full border border-themed bg-brand-50 px-3 py-1 text-xs font-medium text-brand-600 dark:bg-brand-500/15 dark:text-brand-400">
            <app-icon name="gift" [size]="14" /> {{ t('home.hero.badge') }}
          </span>
          <h1 class="mx-auto mt-6 max-w-3xl text-4xl font-bold tracking-tight text-heading sm:text-5xl">{{ t('home.hero.title') }}</h1>
          <p class="mx-auto mt-5 max-w-2xl text-lg text-muted">{{ t('home.hero.subtitle') }}</p>
          <div class="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <a routerLink="/assinar" class="flex h-12 items-center justify-center gap-2 rounded-lg bg-brand-500 px-6 text-sm font-medium text-white transition hover:bg-brand-600">
              {{ t('home.hero.ctaPrimary') }} <app-icon name="arrow-right" [size]="18" />
            </a>
            <a routerLink="/planos" class="flex h-12 items-center justify-center rounded-lg border border-themed px-6 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800">
              {{ t('home.hero.ctaSecondary') }}
            </a>
          </div>

          <div class="mt-14 grid grid-cols-2 gap-6 sm:grid-cols-4">
            @for (s of stats; track s.key) {
              <div>
                <p class="text-3xl font-bold text-heading">{{ s.value }}</p>
                <p class="mt-1 text-sm text-muted">{{ t('home.stats.' + s.key) }}</p>
              </div>
            }
          </div>
        </div>
      </section>

      <!-- Benefits -->
      <section class="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div class="mx-auto max-w-2xl text-center">
          <h2 class="text-3xl font-bold text-heading">{{ t('home.benefits.title') }}</h2>
          <p class="mt-3 text-muted">{{ t('home.benefits.subtitle') }}</p>
        </div>
        <div class="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          @for (b of benefits; track b.key) {
            <div class="surface-card rounded-2xl border p-6">
              <span class="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-500 dark:bg-brand-500/15">
                <app-icon [name]="b.icon" [size]="22" />
              </span>
              <h3 class="mt-4 font-semibold text-heading">{{ t('home.benefits.items.' + b.key + '.title') }}</h3>
              <p class="mt-1.5 text-sm text-muted">{{ t('home.benefits.items.' + b.key + '.desc') }}</p>
            </div>
          }
        </div>
      </section>

      <!-- Plans -->
      <section class="surface-card border-y border-themed">
        <div class="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div class="mx-auto max-w-2xl text-center">
            <h2 class="text-3xl font-bold text-heading">{{ t('home.plans.title') }}</h2>
            <p class="mt-3 text-muted">{{ t('home.plans.subtitle') }}</p>
          </div>
          <div class="mt-8">
            <app-pricing-toggle [cycle]="checkout.cycle()" (changed)="checkout.setCycle($event)" />
          </div>
          <div class="mt-10 grid gap-6 lg:grid-cols-3">
            @for (p of plans(); track p.id) {
              <app-plan-card [plan]="p" [cycle]="checkout.cycle()" (select)="choose($event)" />
            }
          </div>
          <p class="mt-8 text-center text-sm text-muted">
            <a routerLink="/planos" class="font-medium text-brand-600 hover:text-brand-700 dark:text-brand-400">{{ t('home.plans.compare') }} →</a>
          </p>
        </div>
      </section>

      <!-- Social proof -->
      <section class="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div class="mx-auto max-w-2xl text-center">
          <h2 class="text-3xl font-bold text-heading">{{ t('home.social.title') }}</h2>
        </div>
        <div class="mt-12 grid gap-6 lg:grid-cols-3">
          @for (id of testimonials; track id) {
            <figure class="surface-card rounded-2xl border p-6">
              <div class="flex gap-1 text-warning-500">
                @for (i of [0, 1, 2, 3, 4]; track i) { <app-icon name="star" [size]="16" /> }
              </div>
              <blockquote class="mt-4 text-sm text-body">"{{ t('home.social.' + id + '.quote') }}"</blockquote>
              <figcaption class="mt-4 text-sm font-medium text-heading">
                {{ t('home.social.' + id + '.author') }}
                <span class="block text-xs font-normal text-muted">{{ t('home.social.' + id + '.role') }}</span>
              </figcaption>
            </figure>
          }
        </div>
      </section>

      <!-- FAQ -->
      <section class="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
        <h2 class="text-center text-3xl font-bold text-heading">{{ t('home.faq.title') }}</h2>
        <div class="mt-10 space-y-3">
          @for (id of faqs; track id) {
            <div class="surface-card overflow-hidden rounded-xl border">
              <button type="button" (click)="toggleFaq(id)" class="flex w-full items-center justify-between gap-4 px-5 py-4 text-left">
                <span class="font-medium text-heading">{{ t('home.faq.' + id + '.q') }}</span>
                <app-icon name="chevron-down" [size]="18" [class]="'shrink-0 text-muted transition ' + (openFaq() === id ? 'rotate-180' : '')" />
              </button>
              @if (openFaq() === id) { <p class="px-5 pb-4 text-sm text-muted">{{ t('home.faq.' + id + '.a') }}</p> }
            </div>
          }
        </div>
      </section>

      <!-- CTA -->
      <section class="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div class="overflow-hidden rounded-3xl bg-brand-500 px-6 py-14 text-center">
          <h2 class="text-3xl font-bold text-white">{{ t('home.cta.title') }}</h2>
          <p class="mx-auto mt-3 max-w-xl text-brand-50">{{ t('home.cta.subtitle') }}</p>
          <a routerLink="/assinar" class="mt-7 inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-white px-6 text-sm font-semibold text-brand-600 transition hover:bg-brand-50">
            {{ t('home.cta.button') }} <app-icon name="arrow-right" [size]="18" />
          </a>
        </div>
      </section>
    </ng-container>
  `,
})
export class HomePageComponent {
  private sub = inject(SubService);
  private router = inject(Router);
  protected checkout = inject(CheckoutService);

  readonly benefits = BENEFITS;
  readonly stats = STATS;
  readonly testimonials = TESTIMONIALS;
  readonly faqs = FAQS;

  readonly plans = computed(() => this.sub.plans().filter((p) => p.active));
  readonly openFaq = signal<string | null>('q1');

  constructor() {
    usePageTitle();
  }

  choose(p: Plan) {
    this.checkout.selectPlan(p.id);
    this.router.navigate(['/assinar']);
  }

  toggleFaq(id: string) {
    this.openFaq.set(this.openFaq() === id ? null : id);
  }
}
