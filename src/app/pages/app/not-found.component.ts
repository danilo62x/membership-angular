import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoModule } from '@jsverse/transloco';
import { usePageTitle } from '@app/core/page-title';
import { IconComponent } from '../../components/ui/icon-base.component';

@Component({
  selector: 'app-not-found-page',
  standalone: true,
  imports: [RouterLink, TranslocoModule, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex min-h-screen flex-col items-center justify-center px-4 text-center" style="background-color: var(--tx-body-bg)" *transloco="let t">
      <span class="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-50 text-brand-500 dark:bg-brand-500/15">
        <app-icon name="crown" [size]="32" />
      </span>
      <p class="mt-8 text-6xl font-bold text-heading">404</p>
      <h1 class="mt-4 text-2xl font-semibold text-heading">{{ t('notFound.title') }}</h1>
      <p class="mt-2 max-w-md text-muted">{{ t('notFound.desc') }}</p>
      <div class="mt-8 flex gap-3">
        <a routerLink="/" class="flex h-11 items-center justify-center rounded-lg bg-brand-500 px-6 text-sm font-medium text-white transition hover:bg-brand-600">
          {{ t('notFound.home') }}
        </a>
        <a routerLink="/app" class="flex h-11 items-center justify-center rounded-lg border border-themed px-6 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800">
          {{ t('notFound.dashboard') }}
        </a>
      </div>
    </div>
  `,
})
export class NotFoundPageComponent {
  constructor() {
    usePageTitle('notFound.title');
  }
}
