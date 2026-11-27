import type {
  CohortRow,
  ContentItem,
  Invoice,
  Plan,
  RevenueByPlan,
  SeriesPoint,
  Subscriber,
  Subscription,
} from './types';
import { PLAN_RANK, type BillingCycle, type PlanTier } from './types';

// ---- Plans ------------------------------------------------------------------
// Prices in BRL. Annual = ~10x monthly (2 months free) to make the toggle worth it.

export const PLANS: Plan[] = [
  {
    id: 'basico',
    name: 'Básico',
    priceMonthly: 29.9,
    priceAnnual: 299,
    benefitKeys: ['contentLibrary', 'community', 'monthlyNewsletter', 'mobileAccess'],
    popular: false,
    active: true,
    accent: 'brand',
  },
  {
    id: 'pro',
    name: 'Pro',
    priceMonthly: 59.9,
    priceAnnual: 599,
    benefitKeys: [
      'everythingBasico',
      'liveLessons',
      'downloads',
      'prioritySupport',
      'certificates',
    ],
    popular: true,
    active: true,
    accent: 'success',
  },
  {
    id: 'premium',
    name: 'Premium',
    priceMonthly: 119.9,
    priceAnnual: 1199,
    benefitKeys: [
      'everythingPro',
      'oneOnOne',
      'exclusiveEvents',
      'earlyAccess',
      'accountManager',
      'apiAccess',
    ],
    popular: false,
    active: true,
    accent: 'warning',
  },
];

export const planById = (id: PlanTier): Plan => PLANS.find((p) => p.id === id) ?? PLANS[0];

/** Normalized monthly recurring revenue for a plan + cycle. */
export function planMrr(plan: PlanTier, cycle: BillingCycle): number {
  const p = planById(plan);
  return cycle === 'annual' ? Math.round((p.priceAnnual / 12) * 100) / 100 : p.priceMonthly;
}

// ---- Subscribers (40) -------------------------------------------------------

const FIRST = [
  'Ana', 'Bruno', 'Carla', 'Diego', 'Elaine', 'Felipe', 'Gabi', 'Heitor', 'Isabela', 'João',
  'Karina', 'Lucas', 'Mariana', 'Nathan', 'Olívia', 'Paulo', 'Queila', 'Rafael', 'Sofia', 'Tiago',
  'Úrsula', 'Vitor', 'Wagner', 'Ximena', 'Yara', 'Zeca', 'Bianca', 'Caio', 'Débora', 'Eduardo',
  'Fernanda', 'Gustavo', 'Helena', 'Igor', 'Júlia', 'Kevin', 'Larissa', 'Marcelo', 'Natália', 'Otávio',
];
const LAST = [
  'Silva', 'Souza', 'Costa', 'Pereira', 'Almeida', 'Lima', 'Gomes', 'Ribeiro', 'Carvalho', 'Araújo',
  'Fernandes', 'Barbosa', 'Rocha', 'Dias', 'Nunes', 'Moreira', 'Cardoso', 'Teixeira', 'Correia', 'Mendes',
];

function isoDaysFromNow(days: number): string {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + days);
  return d.toISOString();
}

function cohortMonth(monthsAgo: number): string {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() - monthsAgo);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

// Deterministic distribution: 24 ativo, 6 trial, 6 cancelado, 4 inadimplente.
const STATUS_PLAN: { status: Subscriber['status']; plan: PlanTier; cycle: BillingCycle }[] = [];
const push = (n: number, status: Subscriber['status'], plan: PlanTier, cycle: BillingCycle) => {
  for (let i = 0; i < n; i++) STATUS_PLAN.push({ status, plan, cycle });
};
// active across tiers + cycles
push(6, 'ativo', 'basico', 'monthly');
push(4, 'ativo', 'basico', 'annual');
push(5, 'ativo', 'pro', 'monthly');
push(4, 'ativo', 'pro', 'annual');
push(3, 'ativo', 'premium', 'monthly');
push(2, 'ativo', 'premium', 'annual');
// trials (no charge yet, all monthly)
push(3, 'trial', 'pro', 'monthly');
push(2, 'trial', 'basico', 'monthly');
push(1, 'trial', 'premium', 'monthly');
// cancelled
push(3, 'cancelado', 'basico', 'monthly');
push(2, 'cancelado', 'pro', 'monthly');
push(1, 'cancelado', 'premium', 'annual');
// past-due
push(2, 'inadimplente', 'pro', 'monthly');
push(1, 'inadimplente', 'basico', 'monthly');
push(1, 'inadimplente', 'premium', 'monthly');

export const SUBSCRIBERS: Subscriber[] = STATUS_PLAN.map((sp, i) => {
  const name = `${FIRST[i % FIRST.length]} ${LAST[(i * 7) % LAST.length]}`;
  const slug = name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, '.');
  const monthsTenure = (i % 11) + 1;
  const monthlyValue = planMrr(sp.plan, sp.cycle);
  // LTV grows with tenure; cancelled keep their accrued LTV, trials have ~0.
  const ltv =
    sp.status === 'trial'
      ? 0
      : Math.round(monthlyValue * (sp.status === 'cancelado' ? monthsTenure : monthsTenure + 1) * 100) / 100;
  // next charge: ativo soon, trial at trial-end, others null-ish (kept in the past)
  const nextCharge =
    sp.status === 'ativo'
      ? isoDaysFromNow(((i * 3) % 28) + 1)
      : sp.status === 'trial'
        ? isoDaysFromNow((i % 7) + 2)
        : isoDaysFromNow(-(((i % 20) + 3)));
  return {
    id: `sub-${String(i + 1).padStart(2, '0')}`,
    name,
    email: `${slug}@email.com`,
    plan: sp.plan,
    cycle: sp.cycle,
    status: sp.status,
    startedAt: isoDaysFromNow(-(monthsTenure * 30 + (i % 15))),
    nextCharge,
    ltv,
    cohort: cohortMonth(monthsTenure),
  };
});

// ---- Subscriptions (one active record per non-cancelled subscriber) ---------

export const SUBSCRIPTIONS: Subscription[] = SUBSCRIBERS.map((s) => ({
  id: `subscription-${s.id}`,
  subscriberId: s.id,
  plan: s.plan,
  cycle: s.cycle,
  status: s.status,
  // cancelled/past-due/trials contribute 0 to live MRR
  mrr: s.status === 'ativo' ? planMrr(s.plan, s.cycle) : 0,
  renewsAt: s.nextCharge,
}));

// ---- Invoices (~60) ---------------------------------------------------------
// History of charges. Most paid; a handful failed/pending to drive the funnel.

function buildInvoices(): Invoice[] {
  const list: Invoice[] = [];
  let seq = 1;
  const methods: Invoice['method'][] = ['credit-card', 'pix', 'boleto'];
  const year = new Date().getFullYear();

  for (const s of SUBSCRIBERS) {
    if (s.status === 'trial') continue; // trials haven't been billed
    const count = s.status === 'cancelado' ? 2 : s.status === 'inadimplente' ? 3 : 2;
    const amount = s.cycle === 'annual' ? planById(s.plan).priceAnnual : planById(s.plan).priceMonthly;
    for (let k = 0; k < count; k++) {
      const monthsBack = count - k;
      const isLast = k === count - 1;
      // past-due subscribers fail their latest invoice; sprinkle a few pending.
      let status: Invoice['status'] = 'paga';
      if (s.status === 'inadimplente' && isLast) status = 'falhou';
      else if (seq % 17 === 0) status = 'pendente';
      list.push({
        id: `inv-${String(seq).padStart(3, '0')}`,
        number: `INV-${year}-${String(seq).padStart(4, '0')}`,
        subscriberId: s.id,
        plan: s.plan,
        amount,
        date: isoDaysFromNow(-(monthsBack * 30 + (seq % 9))),
        status,
        method: methods[seq % methods.length],
      });
      seq++;
    }
  }
  return list.sort((a, b) => +new Date(b.date) - +new Date(a.date));
}

export const INVOICES: Invoice[] = buildInvoices();

// ---- Exclusive content (12) -------------------------------------------------

export const CONTENT: ContentItem[] = [
  {
    id: 'c01', title: 'Bem-vindo à comunidade', excerpt: 'Tour completo pela plataforma e como aproveitar sua assinatura.',
    kind: 'article', requiredPlan: 'basico', publishedAt: isoDaysFromNow(-2), duration: '6 min', gradient: 'from-brand-500 to-blue-light-500', published: true,
  },
  {
    id: 'c02', title: 'Fundamentos: módulo 1', excerpt: 'A base de tudo. Conceitos essenciais explicados de forma simples.',
    kind: 'lesson', requiredPlan: 'basico', publishedAt: isoDaysFromNow(-5), duration: '24 min', gradient: 'from-blue-light-500 to-cyan-500', published: true,
  },
  {
    id: 'c03', title: 'Checklist de produtividade', excerpt: 'PDF com o passo a passo que usamos internamente.',
    kind: 'download', requiredPlan: 'basico', publishedAt: isoDaysFromNow(-9), duration: '1,2 MB', gradient: 'from-emerald-500 to-teal-500', published: true,
  },
  {
    id: 'c04', title: 'Aula ao vivo: estratégias avançadas', excerpt: 'Gravação da sessão mensal com perguntas e respostas.',
    kind: 'lesson', requiredPlan: 'pro', publishedAt: isoDaysFromNow(-3), duration: '58 min', gradient: 'from-violet-500 to-purple-500', published: true,
  },
  {
    id: 'c05', title: 'Templates premium (pacote)', excerpt: 'Coleção de modelos editáveis prontos para usar.',
    kind: 'download', requiredPlan: 'pro', publishedAt: isoDaysFromNow(-7), duration: '8,4 MB', gradient: 'from-amber-500 to-orange-500', published: true,
  },
  {
    id: 'c06', title: 'Estudo de caso: do zero ao primeiro resultado', excerpt: 'Análise detalhada de uma jornada real.',
    kind: 'article', requiredPlan: 'pro', publishedAt: isoDaysFromNow(-11), duration: '14 min', gradient: 'from-rose-500 to-pink-500', published: true,
  },
  {
    id: 'c07', title: 'Workshop intensivo (parte 1)', excerpt: 'Imersão prática gravada em alta definição.',
    kind: 'lesson', requiredPlan: 'pro', publishedAt: isoDaysFromNow(-15), duration: '1h 12min', gradient: 'from-sky-500 to-indigo-500', published: true,
  },
  {
    id: 'c08', title: 'Mentoria 1:1 — playbook', excerpt: 'Como extrair o máximo das suas sessões individuais.',
    kind: 'article', requiredPlan: 'premium', publishedAt: isoDaysFromNow(-1), duration: '10 min', gradient: 'from-fuchsia-500 to-brand-500', published: true,
  },
  {
    id: 'c09', title: 'Acesso antecipado: novo módulo', excerpt: 'Conteúdo liberado antes para assinantes Premium.',
    kind: 'lesson', requiredPlan: 'premium', publishedAt: isoDaysFromNow(-4), duration: '41 min', gradient: 'from-purple-600 to-fuchsia-600', published: true,
  },
  {
    id: 'c10', title: 'Kit de recursos exclusivos', excerpt: 'Ferramentas, planilhas e automações só para Premium.',
    kind: 'download', requiredPlan: 'premium', publishedAt: isoDaysFromNow(-8), duration: '21 MB', gradient: 'from-indigo-600 to-violet-600', published: true,
  },
  {
    id: 'c11', title: 'Evento exclusivo: bastidores', excerpt: 'Gravação do encontro fechado de membros Premium.',
    kind: 'lesson', requiredPlan: 'premium', publishedAt: isoDaysFromNow(-13), duration: '1h 33min', gradient: 'from-orange-500 to-rose-500', published: true,
  },
  {
    id: 'c12', title: 'Rascunho: próxima trilha', excerpt: 'Material em produção — ainda não publicado.',
    kind: 'article', requiredPlan: 'pro', publishedAt: isoDaysFromNow(6), duration: '—', gradient: 'from-gray-500 to-gray-600', published: false,
  },
];

// ---- Dashboard series -------------------------------------------------------

const MONTH_LABELS = ['Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez', 'Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun'];

/** MRR over the last 12 months (BRL), trending up. */
export const MRR_SERIES: SeriesPoint[] = [
  28400, 30100, 31800, 33500, 35900, 37200, 39800, 41100, 43600, 45200, 47100, 48820,
].map((value, i) => ({ label: MONTH_LABELS[i], value }));

/** Churn rate over the last 12 months (percent). */
export const CHURN_SERIES: SeriesPoint[] = [
  5.8, 5.4, 5.1, 4.9, 4.6, 4.8, 4.3, 4.1, 3.9, 4.0, 3.6, 3.4,
].map((value, i) => ({ label: MONTH_LABELS[i], value }));

/** New subscribers per month (last 12). */
export const NEW_SUBS_SERIES: SeriesPoint[] = [
  18, 21, 19, 24, 22, 26, 28, 25, 31, 29, 33, 30,
].map((value, i) => ({ label: MONTH_LABELS[i], value }));

/** Cohort retention table — % of each monthly cohort still active after N months. */
export const COHORT_RETENTION: CohortRow[] = [
  { cohort: 'Jan', size: 52, retention: [100, 88, 79, 73, 68, 64] },
  { cohort: 'Fev', size: 48, retention: [100, 90, 82, 76, 71, 67] },
  { cohort: 'Mar', size: 61, retention: [100, 86, 78, 72, 67] },
  { cohort: 'Abr', size: 57, retention: [100, 91, 84, 78] },
  { cohort: 'Mai', size: 64, retention: [100, 89, 81] },
  { cohort: 'Jun', size: 70, retention: [100, 92] },
];

// Re-export tier helpers for convenience.
export { PLAN_RANK };
export type { BillingCycle, PlanTier } from './types';

/** Revenue contribution by plan (live MRR), derived from subscriptions. */
export function revenueByPlanFrom(subscriptions: Subscription[]): RevenueByPlan[] {
  const order: PlanTier[] = ['basico', 'pro', 'premium'];
  const map = new Map<PlanTier, number>(order.map((p) => [p, 0]));
  for (const s of subscriptions) {
    if (s.mrr > 0) map.set(s.plan, (map.get(s.plan) ?? 0) + s.mrr);
  }
  return order.map((plan) => ({ plan, value: Math.round((map.get(plan) ?? 0) * 100) / 100 }));
}
