'use strict';

// Sweden ISK (Investeringssparkonto) Schablonskatt & Tax-Free Threshold Engine.
// Legal basis: Inkomstskattelagen (IL) 42 kap. 36-41 §§, Lag (2024:1203) & Prop. 2025/26:1.
// All monetary calculations run in integer öre (1 SEK = 100 öre) to prevent rounding drift.

const LAW_META = Object.freeze({
  region: 'SE',
  taxYear: '2025-2026',
  effectiveFrom: '2025-01-01',
  reviewDue: '2026-12-31',
  authority: 'Skatteverket & Riksgälden',
  officialUrl: 'https://www.skatteverket.se/privat/skatter/vardepapper/investeringssparkonto.4.5fc8c94513259a4ba1d800037851.html'
});

const MAX_SEK = 1_000_000_000;
const MIN_SCHABLON_BPS = 125; // Statutory 1.25% minimum schablonränta floor
const CAPITAL_TAX_PCT = 30;

const TAX_YEARS = Object.freeze({
  2025: Object.freeze({
    year: 2025,
    slrBps: 196, // Riksgälden Statslåneränta per 2024-11-30: 1.96%
    schablonRateBps: 296, // 1.96% + 1.00% = 2.96%
    effectiveRatePct: 0.888, // 30% * 2.96%
    taxFreeSek: 150_000,
    slrDate: '2024-11-30',
    lawRef: 'IL 42 kap. 36 § · Lag (2024:1203)'
  }),
  2026: Object.freeze({
    year: 2026,
    slrBps: 255, // Riksgälden Statslåneränta per 2025-11-30: 2.55%
    schablonRateBps: 355, // 2.55% + 1.00% = 3.55%
    effectiveRatePct: 1.065, // 30% * 3.55%
    taxFreeSek: 300_000,
    slrDate: '2025-11-30',
    lawRef: 'IL 42 kap. 36 § · Prop. 2025/26:1'
  })
});

function parseIsoDateUtc(isoDate) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoDate || '').trim());
  if (!m) return null;
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

function todayUtcMidnightMs(referenceDate = new Date()) {
  if (typeof referenceDate === 'string') {
    const parsed = parseIsoDateUtc(referenceDate);
    if (parsed !== null) return parsed;
  }
  const d = referenceDate instanceof Date && !Number.isNaN(referenceDate.getTime())
    ? referenceDate
    : new Date();
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

function isLawReviewDue(referenceDate = new Date()) {
  const dueMs = parseIsoDateUtc(LAW_META.reviewDue);
  if (dueMs === null) return false;
  return todayUtcMidnightMs(referenceDate) > dueMs;
}

function clampSek(val, fallback = 0) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(MAX_SEK, Math.max(0, Math.round(n)));
}

function clampPct(val, fallback = 2.55) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(25, Math.max(0, Math.round(n * 100) / 100));
}

function toOre(sek) {
  return Math.round(clampSek(sek, 0) * 100);
}

function normalizeConfig(input = {}) {
  const year = Number(input.year) === 2025 ? 2025 : 2026;
  const mode = input.mode === 'quarterly' ? 'quarterly' : 'quick';
  const directSek = clampSek(input.directSek, 500_000);
  const q1Sek = clampSek(input.q1Sek, 460_000);
  const q2Sek = clampSek(input.q2Sek, 480_000);
  const q3Sek = clampSek(input.q3Sek, 510_000);
  const q4Sek = clampSek(input.q4Sek, 550_000);
  const depositsSek = clampSek(input.depositsSek, 0);
  const otherIskUsedSek = clampSek(input.otherIskUsedSek, 0);
  const useCustomSlr = Boolean(input.useCustomSlr);
  const defaultSlr = TAX_YEARS[year].slrBps / 100;
  const customSlrPct = clampPct(input.customSlrPct, defaultSlr);
  return {
    year,
    mode,
    directSek,
    q1Sek,
    q2Sek,
    q3Sek,
    q4Sek,
    depositsSek,
    otherIskUsedSek,
    useCustomSlr,
    customSlrPct
  };
}

function computeCapitalBaseOre(cfg) {
  if (cfg.mode === 'quarterly') {
    const sumOre = toOre(cfg.q1Sek) + toOre(cfg.q2Sek) + toOre(cfg.q3Sek) + toOre(cfg.q4Sek) + toOre(cfg.depositsSek);
    return Math.round(sumOre / 4);
  }
  return toOre(cfg.directSek);
}

function calculateForYear(capitalBaseOre, otherIskUsedOre, year, customSlrBps = null) {
  const meta = TAX_YEARS[year === 2025 ? 2025 : 2026];
  const slrBps = customSlrBps !== null ? customSlrBps : meta.slrBps;
  const schablonRateBps = Math.max(MIN_SCHABLON_BPS, slrBps + 100);
  const taxFreeLimitOre = toOre(meta.taxFreeSek);
  const remainingAllowanceOre = Math.max(0, taxFreeLimitOre - otherIskUsedOre);
  const taxFreeAppliedOre = Math.min(capitalBaseOre, remainingAllowanceOre);
  const taxableBaseOre = capitalBaseOre - taxFreeAppliedOre;

  // Schablonintäkt = taxableBase * schablonRate; Schablonskatt = 30% * Schablonintäkt
  const schablonIntaktOre = Math.round((taxableBaseOre * schablonRateBps) / 10_000);
  const annualTaxOre = Math.round((schablonIntaktOre * CAPITAL_TAX_PCT) / 100);
  const monthlyTaxOre = Math.round(annualTaxOre / 12);
  const statutoryTaxRatePct = (schablonRateBps * CAPITAL_TAX_PCT) / 10_000;
  const effectiveTotalRatePct = capitalBaseOre > 0 ? (annualTaxOre / capitalBaseOre) * 100 : 0;
  const breakEvenReturnPct = effectiveTotalRatePct / (CAPITAL_TAX_PCT / 100);
  const totalAllowanceUsedOre = Math.min(taxFreeLimitOre, taxFreeAppliedOre + Math.min(otherIskUsedOre, taxFreeLimitOre));

  return {
    year: meta.year,
    slrPct: slrBps / 100,
    schablonRatePct: schablonRateBps / 100,
    statutoryTaxRatePct,
    taxFreeLimitOre,
    remainingAllowanceOre,
    capitalBaseOre,
    taxFreeAppliedOre,
    totalAllowanceUsedOre,
    taxableBaseOre,
    schablonIntaktOre,
    annualTaxOre,
    monthlyTaxOre,
    effectiveTotalRatePct,
    breakEvenReturnPct,
    isFullyTaxFree: taxableBaseOre === 0,
    allowanceUsedPct: taxFreeLimitOre > 0
      ? Math.min(100, (totalAllowanceUsedOre / taxFreeLimitOre) * 100)
      : 0
  };
}

function evaluateIsk(input = {}) {
  const cfg = normalizeConfig(input);
  const capitalBaseOre = computeCapitalBaseOre(cfg);
  const otherIskUsedOre = toOre(cfg.otherIskUsedSek);
  const customSlrBps = cfg.useCustomSlr ? Math.round(cfg.customSlrPct * 100) : null;

  const active = calculateForYear(capitalBaseOre, otherIskUsedOre, cfg.year, customSlrBps);
  const y2025 = calculateForYear(capitalBaseOre, otherIskUsedOre, 2025, customSlrBps);
  const y2026 = calculateForYear(capitalBaseOre, otherIskUsedOre, 2026, customSlrBps);

  return {
    config: cfg,
    active,
    y2025,
    y2026,
    savings2026Vs2025Ore: y2025.annualTaxOre - y2026.annualTaxOre,
    reviewDue: isLawReviewDue()
  };
}

if (typeof module !== 'undefined') {
  module.exports = {
    LAW_META,
    TAX_YEARS,
    MAX_SEK,
    MIN_SCHABLON_BPS,
    CAPITAL_TAX_PCT,
    isLawReviewDue,
    clampSek,
    clampPct,
    toOre,
    normalizeConfig,
    computeCapitalBaseOre,
    calculateForYear,
    evaluateIsk
  };
}
