import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { AuthService } from '@app/core/services/auth.service';
import { UiService } from '@app/core/services/ui.service';
import { usePageTitle } from '@app/core/page-title';
import { IconComponent } from '../../components/ui/icon-base.component';
import { AuthShellComponent } from './auth-shell.component';

const INPUT_CLASS =
  'h-11 w-full rounded-lg border border-themed bg-gray-50 pl-10 pr-3 text-sm text-body outline-none focus:border-brand-300 focus-ring dark:bg-gray-900';

@Component({
  selector: 'app-register-page',
  standalone: true,
  imports: [RouterLink, FormsModule, TranslocoModule, IconComponent, AuthShellComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-auth-shell *transloco="let t" [title]="t('auth.registerTitle')" [subtitle]="t('auth.registerSubtitle')">
      <form (submit)="handleSubmit($event)" class="space-y-5">
        <div>
          <label class="mb-2 block text-sm font-medium text-heading" for="name">{{ t('auth.name') }}</label>
          <div class="relative">
            <span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
              <app-icon name="user" [size]="18" />
            </span>
            <input id="name" required [(ngModel)]="name" name="name" [placeholder]="t('auth.namePlaceholder')" [class]="inputClass" />
          </div>
        </div>

        <div>
          <label class="mb-2 block text-sm font-medium text-heading" for="email">{{ t('auth.email') }}</label>
          <div class="relative">
            <span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
              <app-icon name="mail" [size]="18" />
            </span>
            <input id="email" type="email" required [(ngModel)]="email" name="email" placeholder="voce@email.com" [class]="inputClass" />
          </div>
        </div>

        <div>
          <label class="mb-2 block text-sm font-medium text-heading" for="password">{{ t('auth.password') }}</label>
          <div class="relative">
            <span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
              <app-icon name="lock" [size]="18" />
            </span>
            <input id="password" type="password" required [(ngModel)]="password" name="password" placeholder="••••••••" [class]="inputClass" />
          </div>
        </div>

        <button
          type="submit"
          [disabled]="loading()"
          class="flex h-11 w-full items-center justify-center rounded-lg bg-brand-500 text-sm font-medium text-white shadow-theme-xs transition hover:bg-brand-600 focus-ring disabled:cursor-not-allowed disabled:opacity-60"
        >
          @if (loading()) {
            <span class="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white"></span>
          } @else {
            {{ t('auth.registerCta') }}
          }
        </button>
      </form>

      <ng-container authFooter>
        {{ t('auth.hasAccount') }}
        <a routerLink="/login" class="font-medium text-brand-500 hover:text-brand-600">{{ t('auth.loginCta') }}</a>
      </ng-container>
    </app-auth-shell>
  `,
})
export class RegisterPageComponent {
  private auth = inject(AuthService);
  private ui = inject(UiService);
  private router = inject(Router);
  private transloco = inject(TranslocoService);

  readonly inputClass = INPUT_CLASS;
  name = '';
  email = '';
  password = '';
  readonly loading = signal(false);

  constructor() {
    usePageTitle('auth.registerTitle');
  }

  async handleSubmit(e: Event) {
    e.preventDefault();
    this.loading.set(true);
    const ok = await this.auth.register(this.name, this.email, this.password);
    this.loading.set(false);
    if (ok) {
      this.ui.notifySuccess(this.transloco.translate('auth.registerSuccess'));
      this.router.navigateByUrl('/app');
    }
  }
}
