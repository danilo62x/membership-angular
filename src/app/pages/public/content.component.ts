import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoModule } from '@jsverse/transloco';
import { usePageTitle } from '@app/core/page-title';
import { SubService } from '@app/core/services/sub.service';
import { ContentCardComponent } from '../../components/mb/content-card.component';
import { IconComponent } from '../../components/ui/icon-base.component';
import type { ContentKind } from '../../data/types';

const KINDS: (ContentKind | 'all')[] = ['all', 'article', 'lesson', 'download'];

@Component({
  selector: 'app-content-page',
  standalone: true,
  imports: [RouterLink, TranslocoModule, ContentCardComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8" *transloco="let t">
      <div class="mx-auto max-w-2xl text-center">
        <h1 class="text-4xl font-bold text-heading">{{ t('content.heading') }}</h1>
        <p class="mt-4 text-muted">{{ t('content.subheading') }}</p>
      </div>

      <div class="mt-10 flex flex-wrap items-center justify-center gap-2">
        @for (k of kinds; track k) {
          <button
            type="button"
            (click)="kind.set(k)"
            [class]="
              'rounded-lg px-4 py-2 text-sm font-medium transition ' +
              (kind() === k ? 'bg-brand-500 text-white' : 'border border-themed text-body hover:bg-gray-50 dark:hover:bg-gray-800')
            "
          >
            {{ t('content.kindsPlural.' + k) }}
          </button>
        }
      </div>

      <!-- Anonymous visitors see everything locked. -->
      <div class="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        @for (item of filtered(); track item.id) {
          <app-content-card [item]="item" [viewerPlan]="null" />
        }
      </div>

      <div class="surface-card mt-12 flex flex-col items-center gap-4 rounded-2xl border p-8 text-center sm:flex-row sm:justify-between sm:text-left">
        <div class="flex items-center gap-3">
          <span class="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-500 dark:bg-brand-500/15">
            <app-icon name="lock" [size]="22" />
          </span>
          <div>
            <h3 class="font-semibold text-heading">{{ t('content.unlockTitle') }}</h3>
            <p class="text-sm text-muted">{{ t('content.unlockDesc') }}</p>
          </div>
        </div>
        <a routerLink="/assinar" class="flex h-11 items-center justify-center gap-2 rounded-lg bg-brand-500 px-6 text-sm font-medium text-white transition hover:bg-brand-600">
          {{ t('content.unlockCta') }} <app-icon name="arrow-right" [size]="16" />
        </a>
      </div>
    </div>
  `,
})
export class ContentPageComponent {
  private sub = inject(SubService);

  readonly kinds = KINDS;
  readonly kind = signal<(typeof KINDS)[number]>('all');

  private readonly published = computed(() => this.sub.content().filter((c) => c.published));
  readonly filtered = computed(() => {
    const k = this.kind();
    return k === 'all' ? this.published() : this.published().filter((c) => c.kind === k);
  });

  constructor() {
    usePageTitle('content.pageTitle');
  }
}
