import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { usePageTitle } from '@app/core/page-title';
import { AuthService } from '@app/core/services/auth.service';
import { UiService } from '@app/core/services/ui.service';
import { SubService } from '@app/core/services/sub.service';
import { planById } from '../../data/mock';
import { PageHeaderComponent } from '../../components/app/page-header.component';
import { TabsComponent, type TabItem } from '../../components/ui/tabs.component';
import { SwitchToggleComponent } from '../../components/ui/switch-toggle.component';
import { BadgeComponent } from '../../components/ui/badge.component';
import { IconComponent } from '../../components/ui/icon-base.component';
import { FormFieldComponent } from '../../components/ui/form-field.component';
import type { Plan } from '../../data/types';

type NotifKey = 'newSub' | 'failedPayment' | 'churnAlert' | 'weekly';

@Component({
  selector: 'app-settings-page',
  standalone: true,
  imports: [
    ReactiveFormsModule, TranslocoModule, PageHeaderComponent, TabsComponent,
    SwitchToggleComponent, BadgeComponent, IconComponent, FormFieldComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      <app-page-header
        [title]="t('settings.title')"
        [subtitle]="t('settings.subtitle')"
        [crumbs]="[{ label: t('appNav.dashboard'), href: '/app', icon: 'dashboard' }, { label: t('settings.title') }]"
      />
      <div class="surface-card rounded-2xl border p-6">
        <app-tabs [tabs]="tabs(t)" [value]="tab()" (onChange)="tab.set($event)">
          @switch (tab()) {
            @case (0) {
              <form [formGroup]="profileForm" (ngSubmit)="saveProfile()" class="max-w-lg space-y-5">
                <app-form-field name="name" [control]="profileForm.controls.name" [label]="t('settings.profile.name')" />
                <app-form-field name="email" type="email" [control]="profileForm.controls.email" [label]="t('settings.profile.email')" />
                <app-form-field name="role" [control]="profileForm.controls.role" [label]="t('settings.profile.role')" />
                <button type="submit" class="rounded-lg bg-brand-500 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-brand-600">
                  {{ t('common.save') }}
                </button>
              </form>
              <label class="mt-6 flex max-w-lg items-center justify-between rounded-xl border border-themed p-4">
                <span class="text-sm text-body">{{ t('settings.darkMode') }}</span>
                <app-switch-toggle [checked]="ui.darkMode()" (changed)="ui.setDarkMode($event)" />
              </label>
            }
            @case (1) {
              <div class="max-w-lg space-y-5">
                <div class="rounded-xl border border-themed p-5">
                  <div class="flex items-center justify-between">
                    <div>
                      <p class="text-sm text-muted">{{ t('settings.billing.gateway') }}</p>
                      <p class="font-medium text-heading">Stripe · Pagar.me</p>
                    </div>
                    <app-badge color="success" [dot]="true">{{ t('settings.billing.connected') }}</app-badge>
                  </div>
                </div>
                <div class="rounded-xl border border-themed p-5">
                  <p class="text-sm text-muted">{{ t('settings.billing.payout') }}</p>
                  <p class="mt-1 font-medium text-heading">Banco 001 · Ag. 0001 · CC 12345-6</p>
                </div>
                <label class="flex items-center justify-between rounded-xl border border-themed p-5">
                  <span class="text-sm text-body">{{ t('settings.billing.autoRetry') }}</span>
                  <app-switch-toggle [checked]="true" (changed)="noop()" />
                </label>
              </div>
            }
            @case (2) {
              <div class="space-y-3">
                @for (p of plans(); track p.id) {
                  <div class="flex items-center justify-between rounded-xl border border-themed p-4">
                    <div class="flex items-center gap-3">
                      <span class="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-500 dark:bg-brand-500/15">
                        <app-icon [name]="accentIcon(p)" [size]="18" />
                      </span>
                      <div>
                        <p class="font-medium text-heading">{{ planName(p.id) }}</p>
                        <p class="text-xs text-muted">{{ p.benefitKeys.length }} {{ t('settings.plans.benefits') }}</p>
                      </div>
                    </div>
                    <app-badge [color]="p.active ? 'success' : 'gray'">{{ p.active ? t('plansAdmin.active') : t('plansAdmin.archived') }}</app-badge>
                  </div>
                }
                <p class="text-sm text-muted">{{ t('settings.plans.hint') }}</p>
              </div>
            }
            @case (3) {
              <div class="max-w-lg space-y-3">
                @for (k of notifKeys; track k) {
                  <label class="flex items-center justify-between rounded-xl border border-themed p-4">
                    <div>
                      <p class="text-sm font-medium text-heading">{{ t('settings.notifications.' + k + '.title') }}</p>
                      <p class="text-xs text-muted">{{ t('settings.notifications.' + k + '.desc') }}</p>
                    </div>
                    <app-switch-toggle [checked]="notifs()[k]" (changed)="toggleNotif(k, $event)" />
                  </label>
                }
              </div>
            }
          }
        </app-tabs>
      </div>
    </ng-container>
  `,
})
export class SettingsPageComponent {
  private auth = inject(AuthService);
  protected ui = inject(UiService);
  private sub = inject(SubService);
  private fb = inject(FormBuilder);
  private transloco = inject(TranslocoService);

  readonly plans = this.sub.plans;
  readonly tab = signal(0);
  readonly notifKeys: NotifKey[] = ['newSub', 'failedPayment', 'churnAlert', 'weekly'];
  readonly notifs = signal<Record<NotifKey, boolean>>({ newSub: true, failedPayment: true, churnAlert: false, weekly: true });

  readonly profileForm = this.fb.nonNullable.group({
    name: [this.auth.user()?.name ?? ''],
    email: [this.auth.user()?.email ?? ''],
    role: [{ value: this.auth.user()?.role ?? '', disabled: true }],
  });

  constructor() {
    usePageTitle('settings.title');
  }

  tabs(t: (k: string) => string): TabItem[] {
    return [
      { label: t('settings.tabs.profile'), icon: 'user' },
      { label: t('settings.tabs.billing'), icon: 'credit-card' },
      { label: t('settings.tabs.plans'), icon: 'layers' },
      { label: t('settings.tabs.notifications'), icon: 'bell' },
    ];
  }

  accentIcon(p: Plan) {
    return p.accent === 'success' ? 'crown' : p.accent === 'warning' ? 'gift' : 'star';
  }

  planName(plan: import('../../data/types').PlanTier) {
    return planById(plan).name;
  }

  saveProfile() {
    const v = this.profileForm.getRawValue();
    this.auth.updateProfile({ name: v.name, email: v.email });
    this.ui.notifySuccess(this.transloco.translate('settings.savedToast'));
  }

  toggleNotif(k: NotifKey, v: boolean) {
    this.notifs.update((n) => ({ ...n, [k]: v }));
    this.ui.notifySuccess(this.transloco.translate('settings.savedToast'));
  }

  noop() {}
}
