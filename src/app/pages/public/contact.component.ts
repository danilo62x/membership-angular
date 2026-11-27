import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { usePageTitle } from '@app/core/page-title';
import { UiService } from '@app/core/services/ui.service';
import { IconComponent } from '../../components/ui/icon-base.component';
import { FormFieldComponent } from '../../components/ui/form-field.component';

const CHANNELS = [
  { icon: 'mail', key: 'email', value: 'suporte@membros.com' },
  { icon: 'message-circle', key: 'chat', value: '24/7' },
  { icon: 'help', key: 'help', value: 'help.membros.com' },
];

@Component({
  selector: 'app-contact-page',
  standalone: true,
  imports: [ReactiveFormsModule, TranslocoModule, IconComponent, FormFieldComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8" *transloco="let t">
      <div class="mx-auto max-w-2xl text-center">
        <h1 class="text-4xl font-bold text-heading">{{ t('contact.heading') }}</h1>
        <p class="mt-4 text-muted">{{ t('contact.subheading') }}</p>
      </div>

      <div class="mt-12 grid gap-8 lg:grid-cols-3">
        <div class="space-y-4">
          @for (c of channels; track c.key) {
            <div class="surface-card flex items-center gap-3 rounded-2xl border p-5">
              <span class="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-500 dark:bg-brand-500/15">
                <app-icon [name]="c.icon" [size]="20" />
              </span>
              <div>
                <p class="text-sm font-medium text-heading">{{ t('contact.channels.' + c.key) }}</p>
                <p class="text-sm text-muted">{{ c.value }}</p>
              </div>
            </div>
          }
        </div>

        <div class="surface-card rounded-2xl border p-6 lg:col-span-2 md:p-8">
          <form [formGroup]="form" (ngSubmit)="onSubmit()" class="space-y-5">
            <div class="grid gap-5 sm:grid-cols-2">
              <app-form-field
                name="name"
                [control]="form.controls.name"
                [label]="t('contact.fields.name')"
                [placeholder]="t('contact.fields.namePlaceholder')"
                [errors]="{ required: t('contact.errors.name') }"
              />
              <app-form-field
                name="email"
                type="email"
                [control]="form.controls.email"
                [label]="t('contact.fields.email')"
                placeholder="voce@email.com"
                [errors]="{ required: t('contact.errors.email'), email: t('contact.errors.emailInvalid') }"
              />
            </div>
            <app-form-field
              name="message"
              type="textarea"
              [rows]="5"
              [control]="form.controls.message"
              [label]="t('contact.fields.message')"
              [placeholder]="t('contact.fields.messagePlaceholder')"
              [errors]="{ required: t('contact.errors.message'), minlength: t('contact.errors.messageShort') }"
            />
            <button type="submit" class="flex h-11 items-center justify-center gap-2 rounded-lg bg-brand-500 px-6 text-sm font-medium text-white transition hover:bg-brand-600">
              <app-icon name="send" [size]="16" /> {{ t('contact.send') }}
            </button>
          </form>
        </div>
      </div>
    </div>
  `,
})
export class ContactPageComponent {
  private fb = inject(FormBuilder);
  private ui = inject(UiService);
  private transloco = inject(TranslocoService);

  readonly channels = CHANNELS;

  readonly form = this.fb.nonNullable.group({
    name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    message: ['', [Validators.required, Validators.minLength(10)]],
  });

  constructor() {
    usePageTitle('contact.pageTitle');
  }

  onSubmit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.ui.notifySuccess(this.transloco.translate('contact.success'));
    this.form.reset();
  }
}
