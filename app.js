'use strict';

const el = id => document.getElementById(id);
const storageKey = 'se-isk-skatt.language';
const stateKey = 'se-isk-skatt.state.v1';
const stateV2Key = 'se-isk-skatt.state.v2';
const language = el('language');
const dialog = document.querySelector('dialog');
const toast = el('toast');
const toastText = el('toastText');
const undoBtn = el('undoBtn');

const DEFAULT_STATE = Object.freeze({
  year: 2026,
  mode: 'quick',
  directSek: 500_000,
  q1Sek: 460_000,
  q2Sek: 480_000,
  q3Sek: 510_000,
  q4Sek: 550_000,
  depositsSek: 0,
  otherIskUsedSek: 0,
  useCustomSlr: false,
  customSlrPct: 2.55
});

const FIELD_META = Object.freeze([
  { id: 'directAmount', key: 'directSek', kind: 'sek', scope: 'quick' },
  { id: 'q1Input', key: 'q1Sek', kind: 'sek', scope: 'quarterly' },
  { id: 'q2Input', key: 'q2Sek', kind: 'sek', scope: 'quarterly' },
  { id: 'q3Input', key: 'q3Sek', kind: 'sek', scope: 'quarterly' },
  { id: 'q4Input', key: 'q4Sek', kind: 'sek', scope: 'quarterly' },
  { id: 'depositsInput', key: 'depositsSek', kind: 'sek', scope: 'quarterly' },
  { id: 'otherIskInput', key: 'otherIskUsedSek', kind: 'sek', scope: 'always' },
  { id: 'customSlrInput', key: 'customSlrPct', kind: 'slr', scope: 'customSlr' }
]);

const RETRACTED_IDS = Object.freeze([
  'annualTaxOutput', 'mobileTaxOutput', 'allowancePctLabel',
  'bdCapitalBase', 'bdTaxFree', 'bdTaxableBase', 'bdSchablonIntakt',
  'cmp2025Val', 'cmp2026Val', 'compareDelta', 'breakevenNote', 'computedBaseValue'
]);

const ACTION_BTN_IDS = Object.freeze(['mobileShareBtn', 'shareBtn', 'copySummaryBtn', 'printBtn']);

function isValidStateV2(s) {
  if (!s || typeof s !== 'object' || s.schemaVersion !== 2) return false;
  if (![2025, 2026].includes(s.year) || !['quick', 'quarterly'].includes(s.mode)) return false;
  for (const key of ['directSek', 'q1Sek', 'q2Sek', 'q3Sek', 'q4Sek', 'depositsSek', 'otherIskUsedSek']) {
    const n = s[key];
    if (typeof n !== 'number' || !Number.isInteger(n) || n < 0 || n > MAX_SEK) return false;
  }
  return typeof s.useCustomSlr === 'boolean' &&
    typeof s.customSlrPct === 'number' && Number.isFinite(s.customSlrPct) &&
    s.customSlrPct >= 0 && s.customSlrPct <= 25;
}

function toV2Record(cfg) {
  return { ...normalizeConfig(cfg), schemaVersion: 2 };
}

const stateStore = CalculatorKit.createRevisionSafeStorage({
  appId: 'se-isk-skatt',
  legacyKey: stateKey,
  v2Key: stateV2Key,
  targetSchemaVersion: 2,
  defaultState: toV2Record(DEFAULT_STATE),
  validateV2: isValidStateV2,
  transformV1ToV2: raw => {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    return toV2Record(raw);
  },
  projectV2ToV1: v2 => ({ lossless: true, v1State: { ...normalizeConfig(v2), schemaVersion: 1 } })
});

// Draft map tracks raw unaccepted input strings (id -> raw string) without silent clamping or overwriting.
const drafts = new Map();
let pendingHashWarning = false;
let state = loadState();
let lastUndoSnapshot = null;
let toastTimer = 0;

function isFieldActive(meta) {
  if (meta.scope === 'quick') return state.mode === 'quick';
  if (meta.scope === 'quarterly') return state.mode === 'quarterly';
  if (meta.scope === 'customSlr') return state.useCustomSlr;
  return true;
}

function activeDraftErrors() {
  return FIELD_META.filter(m => isFieldActive(m) && drafts.has(m.id));
}

function isDirtyForUpdate() {
  if (activeDraftErrors().length > 0) return true;
  return JSON.stringify(state) !== JSON.stringify(normalizeConfig(DEFAULT_STATE));
}

function showToast(message, options = {}) {
  if (!toast || !toastText) return;
  const durationMs = options.durationMs ?? 2000;
  clearTimeout(toastTimer);
  toastText.textContent = String(message ?? '');
  if (options.canUndo && undoBtn) {
    undoBtn.hidden = false;
    toast.classList.add('has-action');
  } else if (undoBtn) {
    undoBtn.hidden = true;
    toast.classList.remove('has-action');
  }
  if (typeof toast.showPopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    try { toast.showPopover(); } catch {}
  }
  toast.classList.add('show');
  toastTimer = setTimeout(() => {
    toast.classList.remove('show', 'has-action');
    if (undoBtn) undoBtn.hidden = true;
    if (typeof toast.hidePopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    }
  }, durationMs);
}

function parseMetaRaw(meta, raw) {
  if (meta.kind === 'slr') return parseSlrInputStrict(raw);
  return parseSekInputStrict(raw);
}

function decodeHashState() {
  try {
    const hash = String(location.hash || '');
    if (!hash.startsWith('#s=')) return null;
    const params = new URLSearchParams(hash.slice(3));
    const next = { ...DEFAULT_STATE };
    if (params.has('y')) next.year = Number(params.get('y'));
    if (params.has('m')) next.mode = params.get('m') === 'q' ? 'quarterly' : 'quick';
    const hashMap = [
      ['d', 'directAmount', 'directSek', 'sek'],
      ['q1', 'q1Input', 'q1Sek', 'sek'],
      ['q2', 'q2Input', 'q2Sek', 'sek'],
      ['q3', 'q3Input', 'q3Sek', 'sek'],
      ['q4', 'q4Input', 'q4Sek', 'sek'],
      ['dep', 'depositsInput', 'depositsSek', 'sek'],
      ['oth', 'otherIskInput', 'otherIskUsedSek', 'sek']
    ];
    for (const [param, fieldId, key, kind] of hashMap) {
      if (!params.has(param)) continue;
      const raw = params.get(param);
      const parsed = parseMetaRaw({ kind }, raw);
      if (parsed.status === 'ok') next[key] = Number(parsed.value);
      else {
        drafts.set(fieldId, raw);
        pendingHashWarning = true;
      }
    }
    if (params.has('slr')) {
      next.useCustomSlr = true;
      const rawSlr = params.get('slr');
      const parsed = parseSlrInputStrict(rawSlr);
      if (parsed.status === 'ok') next.customSlrPct = Number(parsed.normalized);
      else {
        drafts.set('customSlrInput', rawSlr);
        pendingHashWarning = true;
      }
    }
    return normalizeConfig(next);
  } catch {
    return null;
  }
}

function encodeShareUrl() {
  if (!/^https?:$/.test(location.protocol)) return '';
  const p = new URLSearchParams();
  p.set('y', String(state.year));
  p.set('m', state.mode === 'quarterly' ? 'q' : 'k');
  if (state.mode === 'quarterly') {
    p.set('q1', String(state.q1Sek));
    p.set('q2', String(state.q2Sek));
    p.set('q3', String(state.q3Sek));
    p.set('q4', String(state.q4Sek));
    if (state.depositsSek > 0) p.set('dep', String(state.depositsSek));
  } else {
    p.set('d', String(state.directSek));
  }
  if (state.otherIskUsedSek > 0) p.set('oth', String(state.otherIskUsedSek));
  if (state.useCustomSlr) p.set('slr', String(state.customSlrPct));
  return location.origin + location.pathname + '#s=' + p.toString();
}

function loadState() {
  const fromHash = decodeHashState();
  if (fromHash) return fromHash;
  try {
    const loaded = stateStore.load();
    return normalizeConfig(loaded.state || DEFAULT_STATE);
  } catch {
    return normalizeConfig(DEFAULT_STATE);
  }
}

function saveState() {
  try {
    stateStore.save(toV2Record(state));
  } catch {}
}

let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(storageKey)); } catch {}
el('version').textContent = RELEASE;
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));

function currentLang() {
  return choice || detectLanguage(navigator.languages, navigator.language);
}

function formatSekFromOre(ore, code = currentLang(), showDecimalsIfNonZero = false) {
  const absOre = Math.abs(Math.round(ore));
  const whole = Math.round(absOre / 100);
  const sign = ore < 0 ? '−' : '';
  const locale = code === 'sv' ? 'sv-SE' : 'en-US';
  if (showDecimalsIfNonZero && absOre % 100 !== 0) {
    return sign + (absOre / 100).toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' kr';
  }
  return sign + whole.toLocaleString(locale).replaceAll(',', ' ') + ' kr';
}

function formatShortSek(sek, code) {
  if (sek >= 1_000_000) {
    const v = +(sek / 1_000_000).toFixed(2);
    return v + (code === 'sv' ? ' mnkr' : 'M kr');
  }
  if (sek >= 1_000) {
    const v = Math.round(sek / 1_000);
    return v + 'k kr';
  }
  return sek + ' kr';
}

function formatPct(num, code = currentLang(), decimals = 2) {
  const s = num.toFixed(decimals);
  return code === 'sv' ? s.replaceAll('.', ',') : s;
}

function translate() {
  const code = currentLang();
  const t = messages[code];
  document.documentElement.lang = code;
  document.documentElement.dir = 'ltr';
  document.title = t.appTitle;
  el('appTitle').textContent = t.appTitle;
  language.options[0].textContent = t.auto;
  language.value = choice || 'auto';
  for (const id of ['language', 'help', 'close']) {
    const node = el(id);
    if (node) node.setAttribute('aria-label', t[id]);
  }
  const viewTabs = el('viewTabs');
  if (viewTabs) viewTabs.setAttribute('aria-label', t.viewsLabel);
  const presetRow = el('presetRow');
  if (presetRow) presetRow.setAttribute('aria-label', t.presetsLabel);
  for (const node of document.querySelectorAll('[data-text]')) {
    const key = node.dataset.text;
    if (Object.hasOwn(t, key)) node.textContent = t[key];
  }
  const moreApps = el('moreApps');
  if (moreApps) moreApps.setAttribute('aria-label', t.moreAppsAria);
  const fb = el('feedback');
  if (fb) {
    const ver = typeof RELEASE === 'string' ? RELEASE : '';
    const params = new URLSearchParams({ app: 'se-isk-skatt', v: ver, lang: code });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }
  render();
}

language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(storageKey, choice);
    else localStorage.removeItem(storageKey);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  translate();
};

window.addEventListener('languagechange', () => { if (!choice) translate(); });
el('help').onclick = () => dialog.showModal();

const tabCalc = el('tabCalc');
const tabBreakdown = el('tabBreakdown');
const panelCalc = el('panelCalc');
const panelBreakdown = el('panelBreakdown');

function setActiveTab(tabName) {
  const isCalc = tabName === 'calc';
  tabCalc.setAttribute('aria-selected', String(isCalc));
  tabBreakdown.setAttribute('aria-selected', String(!isCalc));
  panelCalc.classList.toggle('is-active', isCalc);
  panelBreakdown.classList.toggle('is-active', !isCalc);
}
tabCalc.onclick = () => setActiveTab('calc');
tabBreakdown.onclick = () => setActiveTab('breakdown');

function buildSummaryText() {
  if (activeDraftErrors().length > 0) return '';
  const code = currentLang();
  const t = messages[code];
  const res = evaluateIsk(state);
  const a = res.active;
  return t.summaryTemplate
    .replaceAll('{year}', String(a.year))
    .replaceAll('{base}', formatSekFromOre(a.capitalBaseOre, code))
    .replaceAll('{free}', formatSekFromOre(a.taxFreeAppliedOre, code))
    .replaceAll('{taxable}', formatSekFromOre(a.taxableBaseOre, code))
    .replaceAll('{rate}', formatPct(a.schablonRatePct, code, 2))
    .replaceAll('{intakt}', formatSekFromOre(a.schablonIntaktOre, code))
    .replaceAll('{tax}', formatSekFromOre(a.annualTaxOre, code))
    .replaceAll('{monthly}', formatSekFromOre(a.monthlyTaxOre, code))
    .replaceAll('{eff}', formatPct(a.effectiveTotalRatePct, code, 2));
}

async function copyText(text, successMsg, failMsg) {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      showToast(successMsg);
      return true;
    } catch {}
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    showToast(ok ? successMsg : failMsg);
    return ok;
  } catch {
    showToast(failMsg);
    return false;
  }
}

async function handleShare(withSummary = true) {
  if (withSummary && activeDraftErrors().length > 0) return;
  const code = currentLang();
  const t = messages[code];
  const url = withSummary ? encodeShareUrl() : (location.origin + location.pathname);
  const title = document.title;
  const text = withSummary ? buildSummaryText() : title;
  const payload = url && /^https?:$/.test(location.protocol) ? `${text}\n${url}` : text;
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share(url && /^https?:$/.test(location.protocol) ? { title, text, url } : { title, text });
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
  }
  await copyText(payload, t.shareCopied, t.shareFailed);
}

el('share').onclick = () => handleShare(false);
el('shareBtn').onclick = () => handleShare(true);
el('mobileShareBtn').onclick = () => handleShare(true);
el('copySummaryBtn').onclick = () => {
  if (activeDraftErrors().length > 0) return;
  const t = messages[currentLang()];
  copyText(buildSummaryText(), t.copied, t.copyFallback);
};
el('printBtn').onclick = () => {
  if (activeDraftErrors().length > 0) return;
  if (typeof window.print === 'function') window.print();
};

function syncNumericInput(id, value) {
  const node = el(id);
  if (!node || document.activeElement === node) return;
  node.value = drafts.has(id) ? drafts.get(id) : String(value);
}

function renderFieldErrors(t) {
  for (const meta of FIELD_META) {
    const input = el(meta.id);
    if (!input) continue;
    const errId = meta.id + 'DraftError';
    const box = input.parentElement;
    const hasErr = isFieldActive(meta) && drafts.has(meta.id);
    if (!hasErr) {
      document.getElementById(errId)?.remove();
      input.removeAttribute('aria-invalid');
      input.removeAttribute('aria-errormessage');
      box?.classList.remove('is-invalid');
      continue;
    }
    input.setAttribute('aria-invalid', 'true');
    input.setAttribute('aria-errormessage', errId);
    box?.classList.add('is-invalid');
    const msg = meta.kind === 'slr' ? t.errSlrRange : t.errSekRange;
    let note = document.getElementById(errId);
    if (!note) {
      note = document.createElement('small');
      note.id = errId;
      note.className = 'field-error';
      note.setAttribute('role', 'alert');
      box?.insertAdjacentElement('afterend', note);
    }
    note.textContent = msg;
  }
}

function render() {
  const code = currentLang();
  const t = messages[code];
  const isQuarterly = state.mode === 'quarterly';

  for (const btn of document.querySelectorAll('[data-year]')) {
    btn.setAttribute('aria-pressed', String(Number(btn.dataset.year) === state.year));
  }
  for (const btn of document.querySelectorAll('[data-mode]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.mode === state.mode));
  }
  el('quickGroup').hidden = isQuarterly;
  el('quarterlyGroup').hidden = !isQuarterly;

  for (const meta of FIELD_META) syncNumericInput(meta.id, state[meta.key]);
  el('customSlrToggle').checked = state.useCustomSlr;
  el('customSlrBox').hidden = !state.useCustomSlr;

  renderFieldErrors(t);

  const hasInvalid = activeDraftErrors().length > 0;
  for (const id of ACTION_BTN_IDS) {
    const b = el(id);
    if (b) b.disabled = hasInvalid;
  }
  el('panelBreakdown')?.classList.toggle('is-retracted', hasInvalid);
  document.querySelector('.mobile-result-strip')?.classList.toggle('is-retracted', hasInvalid);

  el('heroLabel').textContent = t.heroLabel.replaceAll('{year}', String(state.year));
  el('mobileHeroLabel').textContent = t.mobileHeroLabel.replaceAll('{year}', String(state.year));

  if (hasInvalid) {
    el('lawReviewBanner').hidden = !isLawReviewDue();
    for (const btn of document.querySelectorAll('[data-preset]')) {
      btn.setAttribute('aria-pressed', 'false');
    }
    CalculatorKit.retractDerivedOutputs(RETRACTED_IDS, { placeholder: '—' });
    for (const pid of ['statusPill', 'mobileStatusPill']) {
      const p = el(pid);
      p.textContent = t.pillInvalid;
      p.classList.remove('is-free');
      p.classList.add('is-invalid');
    }
    el('subMetric').textContent = t.subInvalid;
    el('mobileTaxSub').textContent = t.subInvalid;
    el('allowanceBar').style.width = '0%';
    el('allowanceMeterLabel').textContent = t.allowanceMeterLabel
      .replaceAll('{used}', '—')
      .replaceAll('{limit}', formatShortSek(TAX_YEARS[state.year].taxFreeSek, code));
    return;
  }

  for (const btn of document.querySelectorAll('[data-preset]')) {
    const val = Number(btn.dataset.preset);
    btn.setAttribute('aria-pressed', String(!isQuarterly && state.directSek === val));
  }

  const res = evaluateIsk(state);
  state = res.config;
  const a = res.active;

  el('lawReviewBanner').hidden = !res.reviewDue;
  el('computedBaseValue').textContent = formatSekFromOre(a.capitalBaseOre, code);

  const limitStr = formatShortSek(Math.round(a.taxFreeLimitOre / 100), code);
  const taxText = formatSekFromOre(a.annualTaxOre, code);
  const monthlyText = formatSekFromOre(a.monthlyTaxOre, code);
  const effText = formatPct(a.effectiveTotalRatePct, code, 2);
  const pillText = (a.isFullyTaxFree ? t.pillTaxFree : t.pillTaxable).replaceAll('{limit}', limitStr);

  for (const pid of ['statusPill', 'mobileStatusPill']) {
    const p = el(pid);
    p.textContent = pillText;
    p.classList.remove('is-invalid');
    p.classList.toggle('is-free', a.isFullyTaxFree);
  }

  el('annualTaxOutput').textContent = taxText;
  el('mobileTaxOutput').textContent = taxText;
  const sub = t.subMonthly.replaceAll('{monthly}', monthlyText).replaceAll('{eff}', effText);
  el('subMetric').textContent = sub;
  el('mobileTaxSub').textContent = sub;

  const usedOre = a.totalAllowanceUsedOre;
  el('allowanceMeterLabel').textContent = t.allowanceMeterLabel
    .replaceAll('{used}', formatShortSek(Math.round(usedOre / 100), code))
    .replaceAll('{limit}', limitStr);
  const pct = Math.min(100, Math.round(a.allowanceUsedPct));
  el('allowancePctLabel').textContent = pct + '%';
  el('allowanceBar').style.width = pct + '%';

  el('bdCapitalBase').textContent = formatSekFromOre(a.capitalBaseOre, code);
  el('bdTaxFree').textContent = a.taxFreeAppliedOre > 0
    ? '−' + formatSekFromOre(a.taxFreeAppliedOre, code)
    : formatSekFromOre(0, code);
  el('bdTaxableBase').textContent = formatSekFromOre(a.taxableBaseOre, code);
  el('bdSchablonLabel').textContent = t.bdSchablonIntakt.replaceAll('{rate}', formatPct(a.schablonRatePct, code, 2));
  el('bdSchablonIntakt').textContent = formatSekFromOre(a.schablonIntaktOre, code);

  el('cmp2025Label').textContent = t.compare2025.replaceAll('{rate}', formatPct(res.y2025.statutoryTaxRatePct, code, 3));
  el('cmp2026Label').textContent = t.compare2026.replaceAll('{rate}', formatPct(res.y2026.statutoryTaxRatePct, code, 3));
  el('cmp2025Val').textContent = formatSekFromOre(res.y2025.annualTaxOre, code);
  el('cmp2026Val').textContent = formatSekFromOre(res.y2026.annualTaxOre, code);
  const deltaNode = el('compareDelta');
  const diffOre = res.savings2026Vs2025Ore;
  if (diffOre > 0) {
    deltaNode.textContent = t.compareSaved.replaceAll('{delta}', formatSekFromOre(diffOre, code));
    deltaNode.classList.add('is-saved');
  } else if (diffOre < 0) {
    deltaNode.textContent = t.compareHigher.replaceAll('{delta}', formatSekFromOre(Math.abs(diffOre), code));
    deltaNode.classList.remove('is-saved');
  } else {
    deltaNode.textContent = t.compareEqual.replaceAll('{tax}', formatSekFromOre(res.y2026.annualTaxOre, code));
    deltaNode.classList.remove('is-saved');
  }

  const beNode = el('breakevenNote');
  beNode.textContent = a.isFullyTaxFree
    ? t.breakevenFree.replaceAll('{limit}', limitStr)
    : t.breakevenRate.replaceAll('{rate}', formatPct(a.breakEvenReturnPct, code, 2));
}

function bindNumericInput(meta) {
  const node = el(meta.id);
  if (!node) return;
  node.addEventListener('input', () => {
    const parsed = parseMetaRaw(meta, node.value);
    if (parsed.status === 'ok') {
      drafts.delete(meta.id);
      const nextVal = meta.kind === 'slr' ? Number(parsed.normalized) : Number(parsed.value);
      state = normalizeConfig({ ...state, [meta.key]: nextVal });
      saveState();
    } else {
      drafts.set(meta.id, node.value);
    }
    render();
  });
  node.addEventListener('blur', () => {
    if (drafts.has(meta.id)) {
      node.value = drafts.get(meta.id);
      return;
    }
    node.value = String(state[meta.key]);
  });
}

for (const meta of FIELD_META) bindNumericInput(meta);

for (const btn of document.querySelectorAll('[data-year]')) {
  btn.onclick = () => {
    const nextYear = Number(btn.dataset.year);
    const nextSlr = state.useCustomSlr ? state.customSlrPct : TAX_YEARS[nextYear].slrBps / 100;
    state = normalizeConfig({ ...state, year: nextYear, customSlrPct: nextSlr });
    if (!state.useCustomSlr) drafts.delete('customSlrInput');
    saveState();
    render();
  };
}

for (const btn of document.querySelectorAll('[data-mode]')) {
  btn.onclick = () => {
    state = normalizeConfig({ ...state, mode: btn.dataset.mode });
    saveState();
    render();
  };
}

for (const btn of document.querySelectorAll('[data-preset]')) {
  btn.onclick = () => {
    drafts.delete('directAmount');
    state = normalizeConfig({ ...state, mode: 'quick', directSek: Number(btn.dataset.preset) });
    saveState();
    render();
  };
}

el('customSlrToggle').onchange = () => {
  state = normalizeConfig({ ...state, useCustomSlr: el('customSlrToggle').checked });
  saveState();
  render();
};

el('loadSampleBtn').onclick = () => {
  lastUndoSnapshot = { ...state };
  drafts.clear();
  state = normalizeConfig(DEFAULT_STATE);
  saveState();
  render();
  showToast(messages[currentLang()].sampleLoaded, { canUndo: true, durationMs: 3200 });
};

el('resetBtn').onclick = () => {
  lastUndoSnapshot = { ...state };
  drafts.clear();
  state = normalizeConfig({
    ...DEFAULT_STATE,
    year: state.year,
    mode: state.mode,
    directSek: 0,
    q1Sek: 0,
    q2Sek: 0,
    q3Sek: 0,
    q4Sek: 0,
    depositsSek: 0,
    otherIskUsedSek: 0,
    useCustomSlr: false
  });
  saveState();
  render();
  showToast(messages[currentLang()].resetDone, { canUndo: true, durationMs: 3500 });
};

if (undoBtn) {
  undoBtn.onclick = () => {
    if (!lastUndoSnapshot) return;
    drafts.clear();
    state = normalizeConfig(lastUndoSnapshot);
    lastUndoSnapshot = null;
    saveState();
    render();
    toast.classList.remove('show', 'has-action');
    undoBtn.hidden = true;
    if (typeof toast.hidePopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    }
  };
}

translate();
if (pendingHashWarning) {
  pendingHashWarning = false;
  showToast(messages[currentLang()].errHashOutOfRange, { durationMs: 4200 });
}

/* taione-share-result-v1 */
;(function () {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  function getFields() {
    var form = document.querySelector('main form') || document.querySelector('form') || document.querySelector('main') || document.body;
    if (!form) return [];
    var out = [];
    var nodes = form.querySelectorAll('input, select');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (!el.id || el.id === 'langSelect' || el.id === 'manualCopyArea' || el.id === 'manualCopyInput') continue;
      if (el.type === 'hidden' || el.type === 'file' || el.type === 'button' || el.type === 'submit' || el.type === 'reset') continue;
      out.push(el);
    }
    return out;
  }
  function encodeState() {
    var fields = getFields();
    var obj = {};
    for (var i = 0; i < fields.length; i++) {
      var el = fields[i];
      if (el.type === 'checkbox') obj[el.id] = el.checked ? 1 : 0;
      else if (el.type === 'radio') { if (el.checked) obj[el.id] = 1; }
      else if (el.value !== '') obj[el.id] = el.value;
    }
    try { return encodeURIComponent(JSON.stringify(obj)); } catch (_) { return ''; }
  }
  function applyHashState() {
    var h = location.hash || '';
    if (h.indexOf('#s=') !== 0) return;
    var raw = h.slice(3);
    if (!raw || raw.length > 4096) return;
    var data;
    try { data = JSON.parse(decodeURIComponent(raw)); } catch (_) { return; }
    if (!data || typeof data !== 'object' || Array.isArray(data)) return;
    var fields = getFields();
    var changed = false;
    for (var i = 0; i < fields.length; i++) {
      var el = fields[i];
      if (!Object.prototype.hasOwnProperty.call(data, el.id)) continue;
      var val = data[el.id];
      if (el.type === 'checkbox') {
        el.checked = Boolean(val);
        el.dispatchEvent(new Event('change', { bubbles: true }));
        changed = true;
      } else if (el.type === 'radio') {
        if (val) { el.checked = true; el.dispatchEvent(new Event('change', { bubbles: true })); changed = true; }
      } else if (typeof val === 'string' || typeof val === 'number') {
        el.value = String(val);
        el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
        changed = true;
      }
    }
    if (changed && typeof window.recalc === 'function') { try { window.recalc(); } catch (_) {} }
  }
  function buildSummary() {
    var lines = [document.title || 'TaiOne'];
    for (var i = 0; i < 4; i++) {
      var v = document.getElementById('kpi' + i + 'Val');
      if (!v) continue;
      var txt = (v.textContent || '').trim();
      if (!txt || txt === '—' || txt === '-') continue;
      var card = v.closest('.kpi, .kpi-card, .metric, div');
      var lblEl = card ? card.querySelector('.kpi-label, .label, dt, small, span') : null;
      var lbl = lblEl && lblEl !== v ? (lblEl.textContent || '').trim() : '';
      lines.push(lbl ? (lbl + ': ' + txt) : txt);
    }
    if (lines.length === 1) {
      var dts = document.querySelectorAll('main dt');
      for (var j = 0; j < Math.min(4, dts.length); j++) {
        var dd = dts[j].nextElementSibling;
        if (dd && dd.tagName === 'DD' && (dd.textContent || '').trim() && (dd.textContent || '').trim() !== '—') {
          lines.push((dts[j].textContent || '').trim() + ': ' + (dd.textContent || '').trim());
        }
      }
    }
    var isHttp = /^https?:$/.test(location.protocol);
    var url = '';
    if (isHttp) {
      var enc = encodeState();
      url = location.origin + location.pathname + (location.search || '') + (enc ? '#s=' + enc : '');
      lines.push(url);
    }
    return { title: document.title || 'TaiOne', text: lines.join('\n'), url: url };
  }
  function getMsg(key, fallback) {
    var lang = document.documentElement.lang || 'en';
    var M = (typeof messages === 'object' && messages) ? messages : (window.messages || null);
    if (M) {
      var d = M[lang] || M[lang.split('-')[0]] || M.en;
      if (d && d[key]) return d[key];
    }
    return fallback;
  }
  function initShareResult() {
    applyHashState();
    var btn = document.getElementById('shareResultBtn');
    if (!btn) return;
    var copyBtn = document.getElementById('copyBtn');
    if (copyBtn && typeof MutationObserver !== 'undefined') {
      btn.disabled = !!copyBtn.disabled;
      new MutationObserver(function () { btn.disabled = !!copyBtn.disabled; })
        .observe(copyBtn, { attributes: true, attributeFilter: ['disabled'] });
    }
    btn.addEventListener('click', function () {
      var payload = buildSummary();
      if (navigator.share) {
        var shareData = payload.url ? { title: payload.title, text: payload.text, url: payload.url } : { title: payload.title, text: payload.text };
        navigator.share(shareData).catch(function (err) {
          if (err && err.name === 'AbortError') return;
          fallbackCopy(payload.text, btn);
        });
        return;
      }
      fallbackCopy(payload.text, btn);
    });
  }
  function fallbackCopy(text, btn) {
    var orig = btn.textContent;
    var okMsg = getMsg('shareCopied', 'Copied');
    var showOk = function () {
      btn.textContent = okMsg;
      setTimeout(function () { btn.textContent = getMsg('shareResult', orig); }, 1800);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(showOk).catch(function () { showManual(text); });
    } else {
      showManual(text);
    }
  }
  function showManual(text) {
    var box = document.getElementById('manualCopyBox');
    var area = document.getElementById('manualCopyArea') || document.getElementById('manualCopyInput');
    if (box && area) {
      area.value = text;
      box.hidden = false;
      area.focus();
      area.select();
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(initShareResult, 0); });
  else setTimeout(initShareResult, 0);
})();
