'use strict';

// Sweden ISK (Investeringssparkonto) Schablonskatt compatibility adapter.
// Backed deterministically by CalculatorKit (BigInt minor-unit DAG + ruleSets).
// Legal basis: Inkomstskattelagen (IL) 42 kap. 36-41 §§, Lag (2024:1203) & Prop. 2025/26:1.

const _isCommonJs = typeof module !== 'undefined' && typeof require === 'function';
const _kit = _isCommonJs ? require('./calc-kit.js') : globalThis.CalculatorKit;
const _descriptor = _isCommonJs ? require('./calc-descriptor.js') : globalThis.CalculatorDescriptor;

if (!_kit || !_descriptor) {
  throw new Error('CalculatorKit or CalculatorDescriptor failed to load before calc.js');
}

const _engine = _kit.createCalculatorEngine(_descriptor);

// Preserve LAW_META contract (R130): reviewDue intentionally NOT auto-extended during architecture migration.
const LAW_META = Object.freeze({
  region: _descriptor.LAW_META.region,
  taxYear: _descriptor.LAW_META.taxYear,
  effectiveFrom: _descriptor.LAW_META.effectiveFrom,
  reviewDue: _descriptor.LAW_META.reviewDue,
  authority: _descriptor.LAW_META.authority,
  officialUrl: _descriptor.LAW_META.officialUrl
});

const MAX_SEK = 1_000_000_000;
const MIN_SCHABLON_BPS = Number(_descriptor.params.se2026.minSchablonBps);
const CAPITAL_TAX_PCT = Number(_descriptor.params.se2026.capitalTaxPct);

const TAX_YEARS = Object.freeze({
  2025: Object.freeze({
    year: 2025,
    slrBps: Number(_descriptor.params.se2025.slr2025Bps),
    schablonRateBps: Number(_descriptor.params.se2025.slr2025Bps) + 100,
    effectiveRatePct: ((Number(_descriptor.params.se2025.slr2025Bps) + 100) * CAPITAL_TAX_PCT) / 10_000,
    taxFreeSek: Number(_descriptor.params.se2025.taxFree2025Sek),
    slrDate: '2024-11-30',
    lawRef: 'IL 42 kap. 36 § · Lag (2024:1203)'
  }),
  2026: Object.freeze({
    year: 2026,
    slrBps: Number(_descriptor.params.se2026.slr2026Bps),
    schablonRateBps: Number(_descriptor.params.se2026.slr2026Bps) + 100,
    effectiveRatePct: ((Number(_descriptor.params.se2026.slr2026Bps) + 100) * CAPITAL_TAX_PCT) / 10_000,
    taxFreeSek: Number(_descriptor.params.se2026.taxFree2026Sek),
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

function formatSlrDecimalStr(val) {
  const n = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(n)) return '2.55';
  return n.toFixed(2);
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

function projectYearOutputs(o, prefix, yearNum, capitalBaseOre) {
  const slrBps = Number(o[prefix + 'slrBps']);
  const schablonRateBps = Number(o[prefix + 'schablonRateBps']);
  const taxFreeLimitOre = Number(o[prefix + 'taxFreeLimitOre']);
  const remainingAllowanceOre = Number(o[prefix + 'remainingAllowanceOre']);
  const taxFreeAppliedOre = Number(o[prefix + 'taxFreeAppliedOre']);
  const totalAllowanceUsedOre = Number(o[prefix + 'totalAllowanceUsedOre']);
  const taxableBaseOre = Number(o[prefix + 'taxableBaseOre']);
  const schablonIntaktOre = Number(o[prefix + 'schablonIntaktOre']);
  const annualTaxOre = Number(o[prefix + 'annualTaxOre']);
  const monthlyTaxOre = Number(o[prefix + 'monthlyTaxOre']);
  const statutoryTaxRatePct = Number(o[prefix + 'statutoryTaxRateMillipct']) / 1000;
  const effectiveTotalRatePct = capitalBaseOre > 0 ? (annualTaxOre / capitalBaseOre) * 100 : 0;
  const breakEvenReturnPct = effectiveTotalRatePct / (CAPITAL_TAX_PCT / 100);
  const isFullyTaxFree = Boolean(o[prefix + 'isFullyTaxFree']);
  const allowanceUsedPct = taxFreeLimitOre > 0
    ? Math.min(100, (totalAllowanceUsedOre / taxFreeLimitOre) * 100)
    : 0;

  return {
    year: yearNum,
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
    isFullyTaxFree,
    allowanceUsedPct
  };
}

function parseSlrInputStrict(raw) {
  if (raw === undefined || raw === null) return { status: 'missing', value: null, normalized: null, reason: 'empty' };
  const trimmed = String(raw).trim().replace(/[０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 65296));
  if (!trimmed) return { status: 'missing', value: null, normalized: null, reason: 'empty' };
  const hasComma = trimmed.includes(',');
  const hasDot = trimmed.includes('.');
  if (hasComma && hasDot) return { status: 'invalid', value: null, normalized: null, reason: 'mixed-separators' };
  const normalized = hasComma ? trimmed.replace(',', '.') : trimmed;
  const parsed = _kit.parseStrictInputNumber(normalized, {
    digits: 2,
    decimal: '.',
    allowGrouping: false,
    signed: false,
    min: 0n,
    max: 2500n
  });
  return { ...parsed, normalized };
}

function parseSekInputStrict(raw) {
  return _kit.parseStrictInputNumber(typeof raw === 'string' ? raw : String(raw ?? ''), {
    digits: 0,
    decimal: '.',
    group: ',',
    allowGrouping: true,
    allowSpaceGrouping: true,
    signed: false,
    min: 0n,
    max: BigInt(MAX_SEK)
  });
}

function evaluateIskStrict(rawInput = {}, options = {}) {
  const year = Number(rawInput.year) === 2025 ? 2025 : 2026;
  const evaluationDate = options.evaluationDate ?? (year === 2025 ? '2025-01-01' : '2026-01-01');
  const slrParsed = parseSlrInputStrict(rawInput.customSlrPct ?? formatSlrDecimalStr(TAX_YEARS[year].slrBps / 100));
  const payload = {
    mode: rawInput.mode === 'quarterly' ? 'quarterly' : 'quick',
    useCustomSlr: Boolean(rawInput.useCustomSlr),
    customSlrPct: slrParsed.status === 'ok' ? slrParsed.normalized : String(rawInput.customSlrPct ?? '')
  };
  for (const key of ['directSek', 'q1Sek', 'q2Sek', 'q3Sek', 'q4Sek', 'depositsSek', 'otherIskUsedSek']) {
    if (Object.hasOwn(rawInput, key) && rawInput[key] !== undefined) {
      payload[key] = String(rawInput[key]);
    }
  }
  const res = _engine.evaluate(payload, { evaluationDate });
  if (!res.actionsAllowed) {
    return {
      ok: false,
      status: res.status,
      errorField: res.errorField,
      reason: res.reason,
      reviewDue: isLawReviewDue(options.referenceDate)
    };
  }
  const o = res.snapshot.outputs;
  const capitalBaseOre = Number(o.capitalBaseOre);
  const y2025 = projectYearOutputs(o, 'y25_', 2025, capitalBaseOre);
  const y2026 = projectYearOutputs(o, 'y26_', 2026, capitalBaseOre);
  const active = Number(o.activeYear) === 2025 ? y2025 : y2026;
  return {
    ok: true,
    ruleSetId: res.ruleSetId,
    active,
    y2025,
    y2026,
    savings2026Vs2025Ore: Number(o.savings2026Vs2025Ore),
    reviewDue: isLawReviewDue(options.referenceDate)
  };
}

function evaluateFromNormalized(cfg) {
  const res = _engine.evaluate({
    mode: cfg.mode,
    directSek: String(cfg.directSek),
    q1Sek: String(cfg.q1Sek),
    q2Sek: String(cfg.q2Sek),
    q3Sek: String(cfg.q3Sek),
    q4Sek: String(cfg.q4Sek),
    depositsSek: String(cfg.depositsSek),
    otherIskUsedSek: String(cfg.otherIskUsedSek),
    useCustomSlr: cfg.useCustomSlr,
    customSlrPct: formatSlrDecimalStr(cfg.customSlrPct)
  }, {
    evaluationDate: cfg.year === 2025 ? '2025-01-01' : '2026-01-01'
  });
  if (!res.actionsAllowed) {
    throw new Error(`CalculatorKit evaluation failed: ${res.status} (${res.errorField}: ${res.reason})`);
  }
  const o = res.snapshot.outputs;
  const capitalBaseOre = Number(o.capitalBaseOre);
  const y2025 = projectYearOutputs(o, 'y25_', 2025, capitalBaseOre);
  const y2026 = projectYearOutputs(o, 'y26_', 2026, capitalBaseOre);
  const active = Number(o.activeYear) === 2025 ? y2025 : y2026;
  return {
    config: cfg,
    active,
    y2025,
    y2026,
    savings2026Vs2025Ore: Number(o.savings2026Vs2025Ore),
    reviewDue: isLawReviewDue()
  };
}

function computeCapitalBaseOre(cfg) {
  return evaluateFromNormalized(normalizeConfig(cfg)).active.capitalBaseOre;
}

function calculateForYear(capitalBaseOre, otherIskUsedOre, year, customSlrBps = null) {
  const yr = Number(year) === 2025 ? 2025 : 2026;
  const baseSek = Math.round(Number(capitalBaseOre) / 100);
  const otherSek = Math.round(Number(otherIskUsedOre) / 100);
  return evaluateFromNormalized(normalizeConfig({
    year: yr,
    mode: 'quick',
    directSek: baseSek,
    otherIskUsedSek: otherSek,
    useCustomSlr: customSlrBps !== null,
    customSlrPct: customSlrBps !== null ? customSlrBps / 100 : TAX_YEARS[yr].slrBps / 100
  })).active;
}

function evaluateIsk(input = {}) {
  return evaluateFromNormalized(normalizeConfig(input));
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
    evaluateIsk,
    evaluateIskStrict,
    parseSekInputStrict,
    parseSlrInputStrict
  };
}
