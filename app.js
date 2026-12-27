'use strict';

const el = id => document.getElementById(id);
const storageKey = 'se-isk-skatt.language';
const stateKey = 'se-isk-skatt.state.v1';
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

let state = loadState();
let lastUndoSnapshot = null;
let toastTimer = 0;

function isDirtyForUpdate() {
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

function decodeHashState() {
  try {
    const hash = String(location.hash || '');
    if (!hash.startsWith('#s=')) return null;
    const params = new URLSearchParams(hash.slice(3));
    const next = { ...DEFAULT_STATE };
    if (params.has('y')) next.year = Number(params.get('y'));
    if (params.has('m')) next.mode = params.get('m') === 'q' ? 'quarterly' : 'quick';
    if (params.has('d')) next.directSek = Number(params.get('d'));
    if (params.has('q1')) next.q1Sek = Number(params.get('q1'));
    if (params.has('q2')) next.q2Sek = Number(params.get('q2'));
    if (params.has('q3')) next.q3Sek = Number(params.get('q3'));
    if (params.has('q4')) next.q4Sek = Number(params.get('q4'));
    if (params.has('dep')) next.depositsSek = Number(params.get('dep'));
    if (params.has('oth')) next.otherIskUsedSek = Number(params.get('oth'));
    if (params.has('slr')) {
      next.useCustomSlr = true;
      next.customSlrPct = Number(params.get('slr'));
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
    const raw = localStorage.getItem(stateKey);
    if (!raw) return normalizeConfig(DEFAULT_STATE);
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return normalizeConfig(DEFAULT_STATE);
    return normalizeConfig(parsed);
  } catch {
    return normalizeConfig(DEFAULT_STATE);
  }
}

function saveState() {
  try {
    localStorage.setItem(stateKey, JSON.stringify({ ...state, schemaVersion: 1 }));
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

// Mobile tab switching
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
  const code = currentLang();
  const t = messages[code];
  const url = encodeShareUrl();
  const title = document.title;
  const text = withSummary ? buildSummaryText() : title;
  const payload = url ? `${text}\n${url}` : text;
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share(url ? { title, text, url } : { title, text });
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
  const t = messages[currentLang()];
  copyText(buildSummaryText(), t.copied, t.copyFallback);
};
el('printBtn').onclick = () => {
  if (typeof window.print === 'function') window.print();
};

function syncNumericInput(id, value) {
  const node = el(id);
  if (node && document.activeElement !== node) node.value = String(value);
}

function render() {
  const code = currentLang();
  const t = messages[code];
  const res = evaluateIsk(state);
  state = res.config;
  const a = res.active;

  el('lawReviewBanner').hidden = !res.reviewDue;

  for (const btn of document.querySelectorAll('[data-year]')) {
    btn.setAttribute('aria-pressed', String(Number(btn.dataset.year) === state.year));
  }
  for (const btn of document.querySelectorAll('[data-mode]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.mode === state.mode));
  }

  const isQuarterly = state.mode === 'quarterly';
  el('quickGroup').hidden = isQuarterly;
  el('quarterlyGroup').hidden = !isQuarterly;

  for (const btn of document.querySelectorAll('[data-preset]')) {
    const val = Number(btn.dataset.preset);
    btn.setAttribute('aria-pressed', String(!isQuarterly && state.directSek === val));
  }

  syncNumericInput('directAmount', state.directSek);
  syncNumericInput('q1Input', state.q1Sek);
  syncNumericInput('q2Input', state.q2Sek);
  syncNumericInput('q3Input', state.q3Sek);
  syncNumericInput('q4Input', state.q4Sek);
  syncNumericInput('depositsInput', state.depositsSek);
  syncNumericInput('otherIskInput', state.otherIskUsedSek);
  syncNumericInput('customSlrInput', state.customSlrPct);
  el('customSlrToggle').checked = state.useCustomSlr;
  el('customSlrBox').hidden = !state.useCustomSlr;
  el('computedBaseValue').textContent = formatSekFromOre(a.capitalBaseOre, code);

  const limitStr = formatShortSek(Math.round(a.taxFreeLimitOre / 100), code);
  const taxText = formatSekFromOre(a.annualTaxOre, code);
  const monthlyText = formatSekFromOre(a.monthlyTaxOre, code);
  const effText = formatPct(a.effectiveTotalRatePct, code, 2);
  const pillText = (a.isFullyTaxFree ? t.pillTaxFree : t.pillTaxable).replaceAll('{limit}', limitStr);

  el('heroLabel').textContent = t.heroLabel.replaceAll('{year}', String(a.year));
  el('mobileHeroLabel').textContent = t.mobileHeroLabel.replaceAll('{year}', String(a.year));
  el('statusPill').textContent = pillText;
  el('mobileStatusPill').textContent = pillText;
  el('statusPill').classList.toggle('is-free', a.isFullyTaxFree);
  el('mobileStatusPill').classList.toggle('is-free', a.isFullyTaxFree);

  el('annualTaxOutput').textContent = taxText;
  el('mobileTaxOutput').textContent = taxText;
  const sub = t.subMonthly
    .replaceAll('{monthly}', monthlyText)
    .replaceAll('{eff}', effText);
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
  if (a.isFullyTaxFree) {
    beNode.textContent = t.breakevenFree.replaceAll('{limit}', limitStr);
  } else {
    beNode.textContent = t.breakevenRate.replaceAll('{rate}', formatPct(a.breakEvenReturnPct, code, 2));
  }
}

function parseLooseNumber(raw) {
  const cleaned = String(raw ?? '').replaceAll(' ', '').replaceAll('\u00a0', '').replaceAll(',', '.');
  if (!cleaned) return 0;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

function bindNumericInput(id, key, parser = parseLooseNumber) {
  const node = el(id);
  if (!node) return;
  node.addEventListener('input', () => {
    const val = parser(node.value);
    if (val === null) return;
    state = normalizeConfig({ ...state, [key]: val });
    saveState();
    render();
  });
  node.addEventListener('blur', () => {
    node.value = String(state[key]);
  });
}

for (const btn of document.querySelectorAll('[data-year]')) {
  btn.onclick = () => {
    const nextYear = Number(btn.dataset.year);
    const nextSlr = state.useCustomSlr ? state.customSlrPct : TAX_YEARS[nextYear].slrBps / 100;
    state = normalizeConfig({ ...state, year: nextYear, customSlrPct: nextSlr });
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
    state = normalizeConfig({ ...state, mode: 'quick', directSek: Number(btn.dataset.preset) });
    saveState();
    render();
  };
}

bindNumericInput('directAmount', 'directSek');
bindNumericInput('q1Input', 'q1Sek');
bindNumericInput('q2Input', 'q2Sek');
bindNumericInput('q3Input', 'q3Sek');
bindNumericInput('q4Input', 'q4Sek');
bindNumericInput('depositsInput', 'depositsSek');
bindNumericInput('otherIskInput', 'otherIskUsedSek');
bindNumericInput('customSlrInput', 'customSlrPct');

el('customSlrToggle').onchange = () => {
  state = normalizeConfig({ ...state, useCustomSlr: el('customSlrToggle').checked });
  saveState();
  render();
};

el('loadSampleBtn').onclick = () => {
  lastUndoSnapshot = { ...state };
  state = normalizeConfig(DEFAULT_STATE);
  saveState();
  render();
  showToast(messages[currentLang()].sampleLoaded, { canUndo: true, durationMs: 3200 });
};

el('resetBtn').onclick = () => {
  lastUndoSnapshot = { ...state };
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
