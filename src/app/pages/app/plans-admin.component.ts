import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { usePageTitle } from '@app/core/page-title';
import { SubService } from '@app/core/services/sub.service';
import { UiService } from '@app/core/services/ui.service';
import { useLang } from '@app/core/use-lang';
import { formatCurrency } from '../../lib/format';
import { PageHeaderComponent } from '../../components/app/page-header.component';
import { ModalComponent } from '../../components/ui/modal.component';
import { BadgeComponent } from '../../components/ui/badge.component';
import { IconComponent } from '../../components/ui/icon-base.component';
import { FormFieldComponent } from '../../components/ui/form-field.component';
import type { Plan } from '../../data/types';

@Component({
  selector: 'app-plans-admin-page',
  standalone: true,
  imports: [
    ReactiveFormsModule, TranslocoModule, PageHeaderComponent, ModalComponent,
    BadgeComponent, IconComponent, FormFieldComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      <app-page-header
        [title]="t('plansAdmin.title')"
        [subtitle]="t('plansAdmin.subtitle', { count: activeCount() })"
        [crumbs]="[{ label: t('appNav.dashboard'), href: '/app', icon: 'dashboard' }, { label: t('appNav.plans') }]"
      />

      <div class="grid gap-6 lg:grid-cols-3">
        @for (plan of plans(); track plan.id) {
          <div
            [class]="
              'surface-card flex flex-col rounded-2xl border p-6 ' +
              (plan.active ? '' : 'opacity-60 ') +
              (plan.popular ? 'ring-1 ring-brand-500' : '')
            "
          >
            <div class="flex items-start justify-between">
              <div class="flex items-center gap-2.5">
                <span class="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-500 dark:bg-brand-500/15">
                  <app-icon [name]="accentIcon(plan)" [size]="20" />
                </span>
                <div>
                  <h3 class="font-semibold text-heading">{{ plan.name }}</h3>
                  @if (plan.popular) { <app-badge color="brand">{{ t('plans.mostPopular') }}</app-badge> }
                </div>
              </div>
              <app-badge [color]="plan.active ? 'success' : 'gray'" [dot]="true">
                {{ plan.active ? t('plansAdmin.active') : t('plansAdmin.archived') }}
              </app-badge>
            </div>

            <div class="mt-5 space-y-1">
              <p class="text-2xl font-bold text-heading">
                {{ formatCurrency(plan.priceMonthly, lang()) }}
                <span class="text-sm font-normal text-muted">{{ t('plans.perMonth') }}</span>
              </p>
              <p class="text-xs text-muted">{{ t('plansAdmin.annual', { price: formatCurrency(plan.priceAnnual, lang()) }) }}</p>
            </div>

            <ul class="mt-4 flex-1 space-y-2">
              @for (bk of plan.benefitKeys.slice(0, 4); track bk) {
                <li class="flex items-start gap-2 text-sm text-body">
                  <app-icon name="check" [size]="15" [strokeWidth]="2.5" class="mt-0.5 text-success-500" />
                  {{ t('plans.benefits.' + bk) }}
                </li>
              }
            </ul>

            <div class="mt-5 flex gap-2">
              <button
                type="button"
                (click)="openEdit(plan)"
                class="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-themed px-3 py-2 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
              >
                <app-icon name="edit" [size]="15" /> {{ t('common.edit') }}
              </button>
              <button
                type="button"
                (click)="toggleArchive(plan)"
                class="flex items-center justify-center gap-1.5 rounded-lg border border-themed px-3 py-2 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
              >
                <app-icon [name]="plan.active ? 'pause' : 'check'" [size]="15" />
                {{ plan.active ? t('plansAdmin.archive') : t('plansAdmin.activate') }}
              </button>
            </div>
          </div>
        }
      </div>

      <app-modal [open]="editing() !== null" (closed)="editing.set(null)" [title]="t('plansAdmin.editTitle', { name: editing()?.name ?? '' })">
        @if (editing()) {
          <form [formGroup]="form" (ngSubmit)="save()" class="space-y-5">
            <app-form-field name="name" [control]="form.controls.name" [label]="t('plansAdmin.fields.name')" [errors]="{ required: t('plansAdmin.errors.name') }" />
            <div class="grid grid-cols-2 gap-4">
              <app-form-field name="priceMonthly" type="number" step="0.01" [control]="form.controls.priceMonthly" [label]="t('plansAdmin.fields.priceMonthly')" [errors]="{ required: t('plansAdmin.errors.price') }" />
              <app-form-field name="priceAnnual" type="number" step="0.01" [control]="form.controls.priceAnnual" [label]="t('plansAdmin.fields.priceAnnual')" [errors]="{ required: t('plansAdmin.errors.price') }" />
            </div>
            <div class="flex justify-end gap-2 pt-2">
              <button type="button" (click)="editing.set(null)" class="rounded-lg border border-themed px-4 py-2 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800">
                {{ t('common.cancel') }}
              </button>
              <button type="submit" class="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-600">
                {{ t('common.save') }}
              </button>
            </div>
          </form>
        }
      </app-modal>
    </ng-container>
  `,
})
export class PlansAdminPageComponent {
  private sub = inject(SubService);
  private fb = inject(FormBuilder);
  private ui = inject(UiService);
  private transloco = inject(TranslocoService);
  protected readonly lang = useLang();
  protected readonly formatCurrency = formatCurrency;

  readonly plans = this.sub.plans;
  readonly editing = signal<Plan | null>(null);
  readonly activeCount = computed(() => this.plans().filter((p) => p.active).length);

  readonly form = this.fb.nonNullable.group({
    name: ['', Validators.required],
    priceMonthly: [0, [Validators.required, Validators.min(0)]],
    priceAnnual: [0, [Validators.required, Validators.min(0)]],
  });

  constructor() {
    usePageTitle('plansAdmin.title');
  }

  accentIcon(plan: Plan) {
    return plan.accent === 'success' ? 'crown' : plan.accent === 'warning' ? 'gift' : 'star';
  }

  openEdit(plan: Plan) {
    this.editing.set(plan);
    this.form.setValue({ name: plan.name, priceMonthly: plan.priceMonthly, priceAnnual: plan.priceAnnual });
  }

  toggleArchive(plan: Plan) {
    this.sub.archivePlan(plan.id);
    this.ui.notifySuccess(this.transloco.translate(plan.active ? 'plansAdmin.archivedToast' : 'plansAdmin.activatedToast'));
  }

  save() {
    const editing = this.editing();
    if (!editing) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.sub.updatePlan(editing.id, {
      name: v.name,
      priceMonthly: Number(v.priceMonthly),
      priceAnnual: Number(v.priceAnnual),
    });
    this.ui.notifySuccess(this.transloco.translate('plansAdmin.savedToast'));
    this.editing.set(null);
  }
}
