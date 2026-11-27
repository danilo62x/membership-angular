import { DestroyRef, inject, signal, type Signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TranslocoService } from '@jsverse/transloco';

/**
 * Returns a signal that tracks the active i18n language. Use to feed locale-aware
 * formatters (lib/format) so the UI re-renders on language change. Must be called
 * from an injection context (component constructor / field initializer).
 */
export function useLang(): Signal<string> {
  const transloco = inject(TranslocoService);
  const destroyRef = inject(DestroyRef);
  const lang = signal(transloco.getActiveLang());
  transloco.langChanges$.pipe(takeUntilDestroyed(destroyRef)).subscribe((l) => lang.set(l));
  return lang;
}
