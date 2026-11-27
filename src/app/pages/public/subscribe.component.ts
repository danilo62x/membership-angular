import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { usePageTitle } from '@app/core/page-title';
import { SubService } from '@app/core/services/sub.service';
import { CheckoutService } from '@app/core/services/checkout.service';
import { UiService } from '@app/core/services/ui.service';
import { useLang } from '@app/core/use-lang';
import { planById } from '../../data/mock';
import { formatCurrency } from '../../lib/format';
import { IconComponent } from '../../components/ui/icon-base.component';
import { PricingToggleComponent } from '../../components/mb/pricing-toggle.component';
import { FormFieldComponent } from '../../components/ui/form-field.component';
import type { PaymentMethod } from '../../data/types';

const STEP_KEYS = ['plan', 'details', 'payment', 'welcome'];
const METHODS: PaymentMethod[] = ['credit-card', 'pix', 'boleto'];

@Component({
  selector: 'app-subscribe-page',
  standalone: true,
  imports: [RouterLink, ReactiveFormsModule, TranslocoModule, IconComponent, PricingToggleComponent, FormFieldComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8" *transloco="let t">
      <h1 class="text-center text-3xl font-bold text-heading">{{ t('subscribe.heading') }}</h1>
      <p class="mt-3 text-center text-muted">{{ t('subscribe.subheading') }}</p>

      <div class="mt-10">
        <!-- Stepper -->
        <ol class="mb-10 flex items-center justify-center gap-2 sm:gap-4">
          @for (k of stepKeys; track k; let i = $index) {
            <li class="flex items-center gap-2 sm:gap-4">
              <div class="flex items-center gap-2">
                <span
                  [class]="
                    'flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold ' +
                    (i === step() ? 'bg-brand-500 text-white' : i < step() ? 'bg-success-500 text-white' : 'bg-gray-100 text-muted dark:bg-gray-800')
                  "
                >
                  @if (i < step()) { <app-icon name="check" [size]="16" /> } @else { {{ i + 1 }} }
                </span>
                <span [class]="'hidden text-sm font-medium sm:block ' + (i === step() ? 'text-heading' : 'text-muted')">
                  {{ t('subscribe.steps.' + k) }}
                </span>
              </div>
              @if (i < stepKeys.length - 1) { <span class="h-px w-6 bg-gray-200 dark:bg-gray-700 sm:w-10"></span> }
            </li>
          }
        </ol>

        <!-- Step 0 — choose plan -->
        @if (step() === 0) {
          <div class="space-y-6">
            <app-pricing-toggle [cycle]="checkout.cycle()" (changed)="checkout.setCycle($event)" />
            <div class="grid gap-4 sm:grid-cols-3">
              @for (p of plans(); track p.id) {
                <button
                  type="button"
                  (click)="checkout.selectPlan(p.id)"
                  [class]="
                    'surface-card rounded-2xl border p-5 text-left transition ' +
                    (p.id === plan().id ? 'border-brand-500 ring-2 ring-brand-500' : 'hover:border-brand-300')
                  "
                >
                  <div class="flex items-center justify-between">
                    <h3 class="font-semibold text-heading">{{ p.name }}</h3>
                    @if (p.id === plan().id) { <app-icon name="check-circle" [size]="20" class="text-brand-500" /> }
                  </div>
                  <p class="mt-2 text-2xl font-bold text-heading">
                    {{ formatCurrency(checkout.cycle() === 'annual' ? p.priceAnnual / 12 : p.priceMonthly, lang()) }}
                    <span class="text-sm font-normal text-muted">{{ t('plans.perMonth') }}</span>
                  </p>
                </button>
              }
            </div>
            <div class="flex justify-end">
              <button type="button" (click)="step.set(1)" class="flex h-11 items-center gap-2 rounded-lg bg-brand-500 px-6 text-sm font-medium text-white transition hover:bg-brand-600">
                {{ t('subscribe.continue') }} <app-icon name="arrow-right" [size]="16" />
              </button>
            </div>
          </div>
        }

        <!-- Step 1 — details -->
        @if (step() === 1) {
          <form [formGroup]="detailsForm" (ngSubmit)="submitDetails()" class="mx-auto max-w-lg space-y-5">
            <app-form-field
              name="name"
              [control]="detailsForm.controls.name"
              [label]="t('subscribe.fields.name')"
              [placeholder]="t('subscribe.fields.namePlaceholder')"
              [errors]="{ required: t('subscribe.errors.name') }"
            />
            <app-form-field
              name="email"
              type="email"
              [control]="detailsForm.controls.email"
              [label]="t('subscribe.fields.email')"
              placeholder="voce@email.com"
              [errors]="{ required: t('subscribe.errors.email'), email: t('subscribe.errors.emailInvalid') }"
            />
            <app-form-field
              name="document"
              [control]="detailsForm.controls.document"
              [label]="t('subscribe.fields.document')"
              placeholder="000.000.000-00"
              [errors]="{ required: t('subscribe.errors.document') }"
            />
            <div class="flex justify-between">
              <button type="button" (click)="step.set(0)" class="flex h-11 items-center gap-2 rounded-lg border border-themed px-6 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800">
                <app-icon name="arrow-left" [size]="16" /> {{ t('subscribe.back') }}
              </button>
              <button type="submit" class="flex h-11 items-center gap-2 rounded-lg bg-brand-500 px-6 text-sm font-medium text-white transition hover:bg-brand-600">
                {{ t('subscribe.continue') }} <app-icon name="arrow-right" [size]="16" />
              </button>
            </div>
          </form>
        }

        <!-- Step 2 — payment (mock) -->
        @if (step() === 2) {
          <form [formGroup]="paymentForm" (ngSubmit)="submitPayment()" class="mx-auto max-w-lg space-y-5">
            <div class="grid grid-cols-3 gap-2">
              @for (m of methods; track m) {
                <button
                  type="button"
                  (click)="method.set(m)"
                  [class]="
                    'flex flex-col items-center gap-1.5 rounded-xl border p-3 text-xs font-medium transition ' +
                    (method() === m ? 'border-brand-500 bg-brand-50 text-brand-600 dark:bg-brand-500/15' : 'border-themed text-body')
                  "
                >
                  <app-icon [name]="m === 'credit-card' ? 'credit-card' : m === 'pix' ? 'pix' : 'file-invoice'" [size]="18" />
                  {{ t('invoices.methods.' + m) }}
                </button>
              }
            </div>

            @if (method() === 'credit-card') {
              <app-form-field name="cardName" [control]="paymentForm.controls.cardName" [label]="t('subscribe.fields.cardName')" [placeholder]="t('subscribe.fields.cardName')" />
              <app-form-field name="cardNumber" [control]="paymentForm.controls.cardNumber" [label]="t('subscribe.fields.cardNumber')" placeholder="0000 0000 0000 0000" />
              <div class="grid grid-cols-2 gap-4">
                <app-form-field name="expiry" [control]="paymentForm.controls.expiry" [label]="t('subscribe.fields.expiry')" placeholder="MM/AA" />
                <app-form-field name="cvc" [control]="paymentForm.controls.cvc" [label]="t('subscribe.fields.cvc')" placeholder="123" />
              </div>
            }
            @if (method() === 'pix') {
              <div class="rounded-xl border border-dashed border-themed p-6 text-center text-sm text-muted">
                <app-icon name="qr" [size]="40" class="mx-auto text-brand-500" />
                <p class="mt-3">{{ t('subscribe.pixHint') }}</p>
              </div>
            }
            @if (method() === 'boleto') {
              <div class="rounded-xl border border-dashed border-themed p-6 text-center text-sm text-muted">
                <app-icon name="file-invoice" [size]="40" class="mx-auto text-brand-500" />
                <p class="mt-3">{{ t('subscribe.boletoHint') }}</p>
              </div>
            }

            <div class="flex justify-between">
              <button type="button" (click)="step.set(1)" class="flex h-11 items-center gap-2 rounded-lg border border-themed px-6 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800">
                <app-icon name="arrow-left" [size]="16" /> {{ t('subscribe.back') }}
              </button>
              <button type="submit" class="flex h-11 items-center gap-2 rounded-lg bg-brand-500 px-6 text-sm font-medium text-white transition hover:bg-brand-600">
                {{ t('subscribe.confirm', { amount: formatCurrency(price(), lang()) }) }}
              </button>
            </div>
          </form>
        }

        <!-- Step 3 — welcome -->
        @if (step() === 3) {
          <div class="mx-auto max-w-md text-center">
            <span class="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-success-50 text-success-500 dark:bg-success-500/15">
              <app-icon name="check-circle" [size]="36" />
            </span>
            <h2 class="mt-6 text-2xl font-bold text-heading">{{ t('subscribe.welcomeTitle') }}</h2>
            <p class="mt-2 text-muted">{{ t('subscribe.welcomeDesc', { plan: plan().name }) }}</p>
            <div class="surface-card mt-6 rounded-xl border p-4 text-left text-sm">
              <div class="flex items-center justify-between"><span class="text-muted">{{ t('subscribe.summary.plan') }}</span><span class="font-medium text-heading">{{ plan().name }}</span></div>
              <div class="mt-2 flex items-center justify-between"><span class="text-muted">{{ t('subscribe.summary.cycle') }}</span><span class="font-medium text-heading">{{ t('plans.cycles.' + checkout.cycle()) }}</span></div>
              <div class="mt-2 flex items-center justify-between"><span class="text-muted">{{ t('subscribe.summary.total') }}</span><span class="font-bold text-heading">{{ formatCurrency(price(), lang()) }}</span></div>
            </div>
            <div class="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
              <a routerLink="/conteudo" class="flex h-11 items-center justify-center rounded-lg bg-brand-500 px-6 text-sm font-medium text-white transition hover:bg-brand-600">
                {{ t('subscribe.exploreContent') }}
              </a>
              <a routerLink="/" class="flex h-11 items-center justify-center rounded-lg border border-themed px-6 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800">
                {{ t('subscribe.backHome') }}
              </a>
            </div>
          </div>
        }
      </div>
    </div>
  `,
})
export class SubscribePageComponent {
  private sub = inject(SubService);
  private fb = inject(FormBuilder);
  private ui = inject(UiService);
  private transloco = inject(TranslocoService);
  protected checkout = inject(CheckoutService);
  protected readonly lang = useLang();
  protected readonly formatCurrency = formatCurrency;

  readonly stepKeys = STEP_KEYS;
  readonly methods = METHODS;
  readonly step = signal(0);
  readonly method = signal<PaymentMethod>('credit-card');

  readonly plans = computed(() => this.sub.plans().filter((p) => p.active));
  readonly plan = computed(() => planById(this.checkout.selectedPlan() ?? 'pro'));
  readonly price = computed(() =>
    this.checkout.cycle() === 'annual' ? this.plan().priceAnnual : this.plan().priceMonthly
  );

  readonly detailsForm = this.fb.nonNullable.group({
    name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    document: ['', Validators.required],
  });

  readonly paymentForm = this.fb.nonNullable.group({
    cardName: [''],
    cardNumber: [''],
    expiry: [''],
    cvc: [''],
  });

  constructor() {
    usePageTitle('subscribe.pageTitle');
  }

  submitDetails() {
    if (this.detailsForm.invalid) {
      this.detailsForm.markAllAsTouched();
      return;
    }
    this.step.set(2);
  }

  submitPayment() {
    this.step.set(3);
    this.ui.notifySuccess(this.transloco.translate('subscribe.successToast'));
  }
}
