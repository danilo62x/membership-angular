import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { usePageTitle } from '@app/core/page-title';
import { IconComponent } from '../../components/ui/icon-base.component';

const VALUES = [
  { icon: 'crown', key: 'quality' },
  { icon: 'users', key: 'community' },
  { icon: 'repeat', key: 'consistency' },
];

const TEAM = ['ceo', 'cpo', 'editor'];

@Component({
  selector: 'app-about-page',
  standalone: true,
  imports: [RouterLink, TranslocoModule, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8" *transloco="let t">
      <div class="mx-auto max-w-2xl text-center">
        <h1 class="text-4xl font-bold text-heading">{{ t('about.heading') }}</h1>
        <p class="mt-4 text-muted">{{ t('about.subheading') }}</p>
      </div>

      <div class="surface-card mt-12 rounded-3xl border p-8 sm:p-12">
        <p class="text-lg leading-relaxed text-body">{{ t('about.story') }}</p>
      </div>

      <div class="mt-16 grid gap-6 sm:grid-cols-3">
        @for (v of values; track v.key) {
          <div class="surface-card rounded-2xl border p-6 text-center">
            <span class="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-500 dark:bg-brand-500/15">
              <app-icon [name]="v.icon" [size]="24" />
            </span>
            <h3 class="mt-4 font-semibold text-heading">{{ t('about.values.' + v.key + '.title') }}</h3>
            <p class="mt-1.5 text-sm text-muted">{{ t('about.values.' + v.key + '.desc') }}</p>
          </div>
        }
      </div>

      <div class="mt-16">
        <h2 class="text-center text-2xl font-bold text-heading">{{ t('about.teamTitle') }}</h2>
        <div class="mt-8 grid gap-6 sm:grid-cols-3">
          @for (m of team; track m) {
            <div class="surface-card rounded-2xl border p-6 text-center">
              <span class="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-brand-500 text-xl font-bold text-white">
                {{ initial(m) }}
              </span>
              <h3 class="mt-4 font-semibold text-heading">{{ t('about.team.' + m + '.name') }}</h3>
              <p class="text-sm text-muted">{{ t('about.team.' + m + '.role') }}</p>
            </div>
          }
        </div>
      </div>

      <div class="mt-16 text-center">
        <a routerLink="/assinar" class="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-brand-500 px-6 text-sm font-medium text-white transition hover:bg-brand-600">
          {{ t('about.cta') }} <app-icon name="arrow-right" [size]="18" />
        </a>
      </div>
    </div>
  `,
})
export class AboutPageComponent {
  private transloco = inject(TranslocoService);
  readonly values = VALUES;
  readonly team = TEAM;

  constructor() {
    usePageTitle('about.pageTitle');
  }

  initial(m: string) {
    return (this.transloco.translate('about.team.' + m + '.name') as string).charAt(0);
  }
}
