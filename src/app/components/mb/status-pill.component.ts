import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { TranslocoModule } from '@jsverse/transloco';
import { BadgeComponent } from '../ui/badge.component';
import type { SubscriberStatus } from '../../data/types';

type Color = 'success' | 'warning' | 'error' | 'gray';

const MAP: Record<SubscriberStatus, { color: Color; icon: string }> = {
  ativo: { color: 'success', icon: 'check' },
  trial: { color: 'warning', icon: 'clock' },
  inadimplente: { color: 'error', icon: 'alert-triangle' },
  cancelado: { color: 'gray', icon: 'x' },
};

/** Status pill for a subscriber / subscription lifecycle state. */
@Component({
  selector: 'app-status-pill',
  standalone: true,
  imports: [TranslocoModule, BadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-badge [color]="cfg.color" [icon]="cfg.icon">{{ 'subscribers.statuses.' + status | transloco }}</app-badge>
  `,
})
export class StatusPillComponent {
  @Input({ required: true }) status!: SubscriberStatus;
  get cfg() {
    return MAP[this.status];
  }
}
