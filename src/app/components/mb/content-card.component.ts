import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { TranslocoModule } from '@jsverse/transloco';
import { formatDate } from '../../lib/format';
import { useLang } from '@app/core/use-lang';
import { PLAN_RANK } from '../../data/types';
import { planById } from '../../data/mock';
import { IconComponent } from '../ui/icon-base.component';
import type { ContentItem, PlanTier } from '../../data/types';

const KIND_ICON: Record<ContentItem['kind'], string> = {
  article: 'file-text',
  lesson: 'layers',
  download: 'download',
};

/** Vitrine card for exclusive content; locked unless the viewer's plan is high enough. */
@Component({
  selector: 'app-content-card',
  standalone: true,
  imports: [TranslocoModule, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      *transloco="let t"
      type="button"
      (click)="unlocked && open.emit(item)"
      [class]="
        'surface-card group relative flex w-full flex-col overflow-hidden rounded-2xl border text-left transition ' +
        (unlocked ? 'hover:shadow-theme-md' : 'cursor-default')
      "
    >
      <div [class]="'relative h-32 bg-gradient-to-br ' + item.gradient">
        <span class="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-black/25 px-2.5 py-1 text-xs font-medium text-white backdrop-blur">
          <app-icon [name]="kindIcon" [size]="13" />
          {{ t('content.kinds.' + item.kind) }}
        </span>
        <span
          [class]="
            'absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium backdrop-blur ' +
            (unlocked ? 'bg-white/85 text-success-700' : 'bg-black/35 text-white')
          "
        >
          <app-icon [name]="unlocked ? 'unlock' : 'lock'" [size]="13" />
          {{ unlocked ? t('content.unlocked') : requiredName }}
        </span>
        @if (!unlocked) { <div class="absolute inset-0 bg-gray-900/30"></div> }
      </div>

      <div class="flex flex-1 flex-col p-4">
        <h3 class="font-semibold text-heading">{{ item.title }}</h3>
        <p class="mt-1 line-clamp-2 text-sm text-muted">{{ item.excerpt }}</p>
        <div class="mt-auto flex items-center justify-between pt-4 text-xs text-muted">
          <span class="inline-flex items-center gap-1">
            <app-icon name="clock" [size]="13" /> {{ item.duration }}
          </span>
          <span>{{ formatDate(item.publishedAt, lang()) }}</span>
        </div>
      </div>

      @if (!unlocked) {
        <div class="border-t border-themed px-4 py-2.5 text-center text-xs font-medium text-brand-600 dark:text-brand-400">
          {{ t('content.requiresPlan', { plan: requiredName }) }}
        </div>
      }
    </button>
  `,
})
export class ContentCardComponent {
  @Input({ required: true }) item!: ContentItem;
  /** the viewer's current plan; undefined/null = anonymous visitor (everything locked) */
  @Input() viewerPlan?: PlanTier | null;
  @Output() open = new EventEmitter<ContentItem>();

  protected readonly lang = useLang();
  protected readonly formatDate = formatDate;

  get unlocked() {
    return this.viewerPlan != null && PLAN_RANK[this.viewerPlan] >= PLAN_RANK[this.item.requiredPlan];
  }
  get requiredName() {
    return planById(this.item.requiredPlan).name;
  }
  get kindIcon() {
    return KIND_ICON[this.item.kind];
  }
}
