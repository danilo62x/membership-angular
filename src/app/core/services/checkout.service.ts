import { Injectable, effect, signal } from '@angular/core';
import type { BillingCycle, PlanTier } from '../../data/types';

const STORAGE_KEY = 'mb-checkout';

interface Persisted {
  selectedPlan: PlanTier | null;
  cycle: BillingCycle;
}

function load(): Persisted {
  const fallback: Persisted = { selectedPlan: 'pro', cycle: 'monthly' };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { state?: Partial<Persisted> } & Partial<Persisted>;
      const s = parsed.state ?? parsed;
      return { ...fallback, ...s };
    }
  } catch {}
  return fallback;
}

@Injectable({ providedIn: 'root' })
export class CheckoutService {
  private initial = load();

  /** plan the visitor picked on /planos or /assinar (persisted) */
  readonly selectedPlan = signal<PlanTier | null>(this.initial.selectedPlan);
  readonly cycle = signal<BillingCycle>(this.initial.cycle);
  /** wizard step on /assinar: 0 plan, 1 data, 2 payment, 3 welcome */
  readonly step = signal(0);

  constructor() {
    effect(() => {
      try {
        // persist the selected plan + cycle per SPEC
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({ selectedPlan: this.selectedPlan(), cycle: this.cycle() })
        );
      } catch {}
    });
  }

  selectPlan(plan: PlanTier) {
    this.selectedPlan.set(plan);
  }

  setCycle(cycle: BillingCycle) {
    this.cycle.set(cycle);
  }

  setStep(step: number) {
    this.step.set(step);
  }

  reset() {
    this.step.set(0);
  }
}
