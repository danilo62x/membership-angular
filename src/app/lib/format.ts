const LOCALE_MAP: Record<string, string> = {
  'pt-BR': 'pt-BR',
  en: 'en-US',
  es: 'es-ES',
};

/** Display currency tied to the active i18n language. */
const CURRENCY_BY_LANG: Record<string, 'BRL' | 'USD' | 'EUR'> = {
  'pt-BR': 'BRL',
  en: 'USD',
  es: 'EUR',
};

/**
 * Format a monetary value. The mock data is authored in BRL; for en/es we keep
 * the same numbers but switch the currency symbol/locale so the UI reads native.
 */
export function formatCurrency(value: number, lang = 'pt-BR'): string {
  const locale = LOCALE_MAP[lang] ?? 'pt-BR';
  const currency = CURRENCY_BY_LANG[lang] ?? 'BRL';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

/** Compact currency, e.g. R$ 48,2 mil (used for big KPI/MRR values). */
export function formatCurrencyCompact(value: number, lang = 'pt-BR'): string {
  const locale = LOCALE_MAP[lang] ?? 'pt-BR';
  const currency = CURRENCY_BY_LANG[lang] ?? 'BRL';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(value);
}

/** Percent with optional sign, e.g. 3,2% or +3,2% / −1,1%. */
export function formatPercent(value: number, lang = 'pt-BR', signed = false): string {
  const locale = LOCALE_MAP[lang] ?? 'pt-BR';
  const sign = signed ? (value > 0 ? '+' : value < 0 ? '−' : '') : '';
  const n = new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(
    Math.abs(value)
  );
  return `${sign}${n}%`;
}

/** Plain integer with locale grouping, e.g. 1.284. */
export function formatNumber(value: number, lang = 'pt-BR'): string {
  const locale = LOCALE_MAP[lang] ?? 'pt-BR';
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(value);
}

/** Tailwind text color class for a delta (green up / red down / muted flat). */
export function deltaColor(value: number): string {
  if (value > 0) return 'text-success-600 dark:text-success-500';
  if (value < 0) return 'text-error-600 dark:text-error-500';
  return 'text-muted';
}

/** Locale-aware date. */
export function formatDate(iso: string, lang = 'pt-BR'): string {
  const locale = LOCALE_MAP[lang] ?? 'pt-BR';
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(new Date(iso));
}

/** Locale-aware date + time. */
export function formatDateTime(iso: string, lang = 'pt-BR'): string {
  const locale = LOCALE_MAP[lang] ?? 'pt-BR';
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));
}

/** Relative day count to a future date, e.g. "em 4 dias" handled by caller via key. */
export function daysUntil(iso: string): number {
  const diff = new Date(iso).getTime() - Date.now();
  return Math.ceil(diff / 86400000);
}
