import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { usePageTitle } from '@app/core/page-title';
import { SubService } from '@app/core/services/sub.service';
import { UiService } from '@app/core/services/ui.service';
import { useLang } from '@app/core/use-lang';
import { planById } from '../../data/mock';
import { formatDate } from '../../lib/format';
import { PageHeaderComponent } from '../../components/app/page-header.component';
import { ModalComponent } from '../../components/ui/modal.component';
import { BadgeComponent } from '../../components/ui/badge.component';
import { SwitchToggleComponent } from '../../components/ui/switch-toggle.component';
import { IconComponent } from '../../components/ui/icon-base.component';
import { FormFieldComponent } from '../../components/ui/form-field.component';
import type { ContentItem, ContentKind } from '../../data/types';

const KIND_ICON: Record<ContentKind, string> = {
  article: 'file-text',
  lesson: 'layers',
  download: 'download',
};

@Component({
  selector: 'app-content-admin-page',
  standalone: true,
  imports: [
    ReactiveFormsModule, TranslocoModule, PageHeaderComponent, ModalComponent,
    BadgeComponent, SwitchToggleComponent, IconComponent, FormFieldComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      <app-page-header
        [title]="t('contentAdmin.title')"
        [subtitle]="t('contentAdmin.subtitle', { count: content().length })"
        [crumbs]="[{ label: t('appNav.dashboard'), href: '/app', icon: 'dashboard' }, { label: t('appNav.contentAdmin') }]"
      >
        <button
          type="button"
          (click)="open.set(true)"
          class="flex h-10 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
        >
          <app-icon name="plus" [size]="16" /> {{ t('contentAdmin.add') }}
        </button>
      </app-page-header>

      <div class="surface-card overflow-hidden rounded-2xl border">
        <div class="overflow-x-auto">
          <table class="w-full text-left text-sm">
            <thead>
              <tr class="border-b border-themed text-muted">
                <th class="px-5 py-3 font-medium">{{ t('contentAdmin.columns.title') }}</th>
                <th class="px-5 py-3 font-medium">{{ t('contentAdmin.columns.kind') }}</th>
                <th class="px-5 py-3 font-medium">{{ t('contentAdmin.columns.requiredPlan') }}</th>
                <th class="px-5 py-3 font-medium">{{ t('contentAdmin.columns.published') }}</th>
                <th class="px-5 py-3 font-medium">{{ t('contentAdmin.columns.date') }}</th>
              </tr>
            </thead>
            <tbody>
              @for (c of content(); track c.id) {
                <tr class="border-b border-themed last:border-0">
                  <td class="px-5 py-3">
                    <div class="flex items-center gap-3">
                      <span class="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand-500 dark:bg-brand-500/15">
                        <app-icon [name]="kindIcon(c.kind)" [size]="16" />
                      </span>
                      <div>
                        <p class="font-medium text-heading">{{ c.title }}</p>
                        <p class="line-clamp-1 max-w-xs text-xs text-muted">{{ c.excerpt }}</p>
                      </div>
                    </div>
                  </td>
                  <td class="px-5 py-3 text-muted">{{ t('content.kinds.' + c.kind) }}</td>
                  <td class="px-5 py-3">
                    <app-badge color="brand" icon="lock">{{ planName(c.requiredPlan) }}</app-badge>
                  </td>
                  <td class="px-5 py-3">
                    <app-switch-toggle [checked]="c.published" size="sm" (changed)="togglePublished(c)" />
                  </td>
                  <td class="px-5 py-3 text-muted">{{ formatDate(c.publishedAt, lang()) }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>

      <app-modal [open]="open()" (closed)="open.set(false)" [title]="t('contentAdmin.addTitle')">
        <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-5">
          <app-form-field name="title" [control]="form.controls.title" [label]="t('contentAdmin.fields.title')" [errors]="{ required: t('contentAdmin.errors.title') }" />
          <app-form-field name="excerpt" type="textarea" [rows]="3" [control]="form.controls.excerpt" [label]="t('contentAdmin.fields.excerpt')" [errors]="{ required: t('contentAdmin.errors.excerpt') }" />
          <div class="grid grid-cols-2 gap-4">
            <app-form-field name="kind" type="select" [control]="form.controls.kind" [label]="t('contentAdmin.fields.kind')">
              <option value="article">{{ t('content.kinds.article') }}</option>
              <option value="lesson">{{ t('content.kinds.lesson') }}</option>
              <option value="download">{{ t('content.kinds.download') }}</option>
            </app-form-field>
            <app-form-field name="requiredPlan" type="select" [control]="form.controls.requiredPlan" [label]="t('contentAdmin.fields.requiredPlan')">
              <option value="basico">{{ t('plans.tiers.basico') }}</option>
              <option value="pro">{{ t('plans.tiers.pro') }}</option>
              <option value="premium">{{ t('plans.tiers.premium') }}</option>
            </app-form-field>
          </div>
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" (click)="open.set(false)" class="rounded-lg border border-themed px-4 py-2 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800">
              {{ t('common.cancel') }}
            </button>
            <button type="submit" class="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-600">
              {{ t('common.create') }}
            </button>
          </div>
        </form>
      </app-modal>
    </ng-container>
  `,
})
export class ContentAdminPageComponent {
  private sub = inject(SubService);
  private fb = inject(FormBuilder);
  private ui = inject(UiService);
  private transloco = inject(TranslocoService);
  protected readonly lang = useLang();
  protected readonly formatDate = formatDate;

  readonly content = this.sub.content;
  readonly open = signal(false);

  readonly form = this.fb.nonNullable.group({
    title: ['', Validators.required],
    excerpt: ['', Validators.required],
    kind: ['article' as ContentKind],
    requiredPlan: ['pro' as import('../../data/types').PlanTier],
  });

  constructor() {
    usePageTitle('contentAdmin.title');
  }

  kindIcon(kind: ContentKind) {
    return KIND_ICON[kind];
  }

  planName(plan: import('../../data/types').PlanTier) {
    return planById(plan).name;
  }

  togglePublished(c: ContentItem) {
    this.sub.toggleContentPublished(c.id);
    this.ui.notifySuccess(this.transloco.translate('contentAdmin.toggled'));
  }

  submit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.sub.addContent({
      title: v.title,
      excerpt: v.excerpt,
      kind: v.kind,
      requiredPlan: v.requiredPlan,
      publishedAt: new Date().toISOString(),
      duration: v.kind === 'download' ? '1 MB' : '10 min',
      gradient: 'from-brand-500 to-blue-light-500',
      published: true,
    });
    this.ui.notifySuccess(this.transloco.translate('contentAdmin.addedToast'));
    this.form.reset({ title: '', excerpt: '', kind: 'article', requiredPlan: 'pro' });
    this.open.set(false);
  }
}
