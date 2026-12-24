'use strict';
const C = window.ConverterCore;
const $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
let category = params.get('cat') || localStorage.getItem('ouc-category') || 'length';
if (!C.CATEGORIES[category]) category = 'length';
let customRates = {};
try { customRates = JSON.parse(localStorage.getItem('ouc-rates') || '{}'); } catch (e) { customRates = {}; }
if (customRates.ngn && !customRates.NGN) customRates.NGN = customRates.ngn; // v1.1 migration
let history = [];
let favourites = [];
try { favourites = JSON.parse(localStorage.getItem('ouc-favourites') || '[]'); } catch (e) { favourites = []; }
function isPremium() {
  var cfg = window.OCHAGWU_PREMIUM_CONFIG || {};
  if (cfg.separatePremium) return true;
  try { var e = JSON.parse(localStorage.getItem('ochagwu_entitlement') || 'null');
    return !!(e && e.premium && Date.now() - (e.checkedAt || 0) < 7 * 24 * 3600 * 1000); } catch (err) { return false; }
}
try { history = JSON.parse(localStorage.getItem('ouc-history') || '[]'); } catch (e) { history = []; }
if (localStorage.getItem('ouc-theme') === 'dark') document.body.classList.add('dark');

const defaults = { length:['km','mi'], mass:['kg','lb'], temperature:['c','f'], area:['ha','acre'],
  volume:['l','gal'], speed:['kmh','mph'], time:['h','min'], data:['gb','mb'], energy:['kwh','j'],
  pressure:['bar','psi'], currency:['USD','NGN'], crypto:['BTC','NGN'] };
const selected = {}; // category -> [from,to] remembered this session

/* ---------- Live rates state (v1.3) ---------- */
const CACHE_KEY = 'ouc-rates-cache-v12';
let fiat = null;        // {rates, sources, updatedAt, erUpdatedUtc, state:'live'|'cached'|'snapshot'}
let cryptoPrices = null, cryptoUpdatedAt = null;
let parallel = null;    // {value, updatedAt, state:'live'|'cached'}
let refreshing = false, lastRefreshAt = 0;

function snapshotFiat() {
  return { rates: Object.assign({}, C.SNAPSHOT_RATES_USD), sources: {},
           updatedAt: null, state: 'snapshot' };
}
function loadCache() {
  try {
    const cache = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
    if (cache && cache.fiat && cache.fiat.rates) {
      fiat = Object.assign({}, cache.fiat, { state: 'cached' });
      cryptoPrices = cache.cryptoPrices || null;
      cryptoUpdatedAt = cache.cryptoUpdatedAt || null;
      parallel = cache.parallel ? Object.assign({}, cache.parallel, { state: 'cached' }) : null;
      return;
    }
  } catch (e) { /* fall through to snapshot */ }
  fiat = snapshotFiat();
}
function saveCache() {
  try { localStorage.setItem(CACHE_KEY, JSON.stringify({
    fiat: { rates: fiat.rates, sources: fiat.sources, updatedAt: fiat.updatedAt, erUpdatedUtc: fiat.erUpdatedUtc || null, frankDate: fiat.frankDate || null },
    cryptoPrices, cryptoUpdatedAt,
    parallel: parallel ? { value: parallel.value, updatedAt: parallel.updatedAt } : null,
  })); } catch (e) { /* storage full/blocked: app still works */ }
}
function effectiveFiatRates() {
  const rates = Object.assign({}, fiat.rates);
  if (customRates.NGN > 0) rates.NGN = customRates.NGN; // manual override wins
  return rates;
}
function fmtTime(ts) { return ts ? new Date(ts).toLocaleString() : '—'; }

async function fetchJson(url, options) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15000);
  try {
    // cache:'no-store' forces a fresh network response. No cache-buster
    // query: Frankfurter rejects unknown parameters with HTTP 422.
    const res = await fetch(url, Object.assign({ signal: ctrl.signal, cache: 'no-store',
      headers: { 'Cache-Control': 'no-cache' } }, options || {}));
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return await res.json();
  } finally { clearTimeout(timer); }
}
async function fetchFiat() {
  const [erRes, frankRes] = await Promise.allSettled([
    fetchJson('https://open.er-api.com/v6/latest/USD'),
    fetchJson('https://api.frankfurter.dev/v2/rates?base=USD'),
  ]);
  const er = erRes.status === 'fulfilled' ? C.parseErApi(erRes.value) : null;
  const frank = frankRes.status === 'fulfilled' ? C.parseFrankfurter(frankRes.value) : null;
  if (!er && !frank) throw new Error('fiat sources unavailable');
  const merged = C.mergeFiatRates(er, frank);
  fiat = { rates: merged.rates, sources: merged.sources, updatedAt: Date.now(),
           erUpdatedUtc: er ? er.updatedUtc : null, frankDate: merged.dates && merged.dates.NGN ? merged.dates.NGN : null, state: 'live' };
}
async function fetchCrypto() {
  const symbols = C.CRYPTO_LIST.filter(c => c.symbol !== 'USDT').map(c => c.symbol + 'USDT');
  const json = await fetchJson('https://data-api.binance.vision/api/v3/ticker/price?symbols=' +
    encodeURIComponent(JSON.stringify(symbols)));
  const prices = C.parseBinance(json);
  if (!prices.BTC || !prices.USDT || !prices.USDC) throw new Error('crypto prices incomplete');
  cryptoPrices = prices; cryptoUpdatedAt = Date.now();
}
async function fetchParallel() {
  // Best-effort Bybit P2P USDT/NGN indicator. No CORS guarantee from app
  // shells: failure degrades to cached/unavailable, never a fake number.
  const side = async s => {
    const json = await fetchJson('https://api2.bybit.com/fiat/otc/item/online', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tokenId: 'USDT', currencyId: 'NGN', payment: [], side: s, size: '20', page: '1', amount: '' }),
    });
    const items = (json && json.result && json.result.items) || [];
    return items
      .filter(i => Number(i.recentExecuteRate) >= 95 && Number(i.recentOrderNum) >= 50)
      .map(i => Number(i.price)).filter(p => p > 0);
  };
  const [buy, sell] = await Promise.all([side('1'), side('0')]);
  const value = C.parallelIndicator(buy, sell);
  if (!value) throw new Error('parallel indicator unavailable');
  parallel = { value, updatedAt: Date.now(), state: 'live' };
}
async function refreshRates(manual) {
  if (refreshing) return;
  if (manual && fiat.state === 'live' && Date.now() - lastRefreshAt < 5000) {
    $('ratesStatus').textContent = 'Just refreshed — please wait a few seconds.';
    return;
  }
  refreshing = true; lastRefreshAt = Date.now();
  const btn = $('refreshBtn'); if (btn) btn.disabled = true;
  const fiatStale = !fiat.updatedAt || Date.now() - fiat.updatedAt > 3600 * 1000;
  const jobs = [fetchCrypto(), fetchParallel()];
  if (manual || fiatStale) jobs.push(fetchFiat());
  const results = await Promise.allSettled(jobs);
  const anyOk = results.some(r => r.status === 'fulfilled');
  const fiatJobIndex = (manual || fiatStale) ? 2 : -1;
  const fiatFailed = fiatJobIndex >= 0 && results[fiatJobIndex].status === 'rejected';
  if (anyOk) saveCache();
  refreshing = false; if (btn) btn.disabled = false;
  update(false);
  if (manual && fiatFailed) $('ratesStatus').textContent =
    '⚠ Could not reach live rate sources — showing ' + (fiat.state === 'snapshot' ? 'offline snapshot dated ' + C.CURRENCY_SNAPSHOT_DATE : 'saved rates from ' + fmtTime(fiat.updatedAt)) + '. Tap Refresh to retry.';
}

function ratesStatusText() {
  const override = customRates.NGN > 0 ? ' · ⚠ your saved rate ₦' + C.formatNumber(customRates.NGN) + '/$ overrides live USD→NGN (clear it to use live)' : '';
  if (category === 'crypto') {
    return (cryptoPrices
      ? 'Live crypto prices (Binance) · updated ' + fmtTime(cryptoUpdatedAt)
      : 'Crypto prices unavailable right now — check your connection and tap Refresh.') + override;
  }
  const cov = C.fiatCoverage(fiat.rates);
  const sourceDate = fiat.erUpdatedUtc || fiat.frankDate || null;
  if (fiat.state === 'live') return 'Live daily rates (ExchangeRate-API + Frankfurter) · 1 USD = ₦' +
    C.formatNumber(fiat.rates.NGN) + ' · ' + cov.covered + ' of ' + cov.total +
    ' currencies · source updated ' + (sourceDate || fmtTime(fiat.updatedAt)) +
    ' · checked ' + fmtTime(fiat.updatedAt) + override;
  if (fiat.state === 'cached') {
    const ageH = fiat.updatedAt ? (Date.now() - fiat.updatedAt) / 3600000 : null;
    const age = ageH === null ? '' : ageH < 1 ? ' · under 1 hour old' : ageH < 48
      ? ' · ' + Math.round(ageH) + ' hours old' : ' · ' + Math.round(ageH / 24) + ' days old — STALE';
    return '⚠ Saved rates — not live · 1 USD = ₦' + C.formatNumber(fiat.rates.NGN) +
      ' · saved ' + fmtTime(fiat.updatedAt) + age + ' · ' + cov.covered + ' of ' + cov.total +
      ' currencies · tap Refresh for live' + override;
  }
  return '⚠ Offline snapshot dated ' + C.CURRENCY_SNAPSHOT_DATE + ' — not live · 1 USD = ₦' +
    C.formatNumber(fiat.rates.NGN) + ' · connect and tap Refresh for live rates.' + override;
}

/* ---------- UI ---------- */
function fillChips() {
  $('chips').innerHTML = '';
  Object.entries(C.CATEGORIES).forEach(([id, cat]) => {
    const b = document.createElement('button');
    b.textContent = cat.icon + ' ' + cat.label;
    b.setAttribute('aria-pressed', String(id === category));
    b.onclick = () => { category = id; localStorage.setItem('ouc-category', id); $('unitSearch').value = ''; fillChips(); fillUnits(); update(true); };
    $('chips').appendChild(b);
  });
}
function unitOptions() {
  const q = $('unitSearch').value;
  if (category === 'currency') return C.searchCurrencies(q).map(c => ({ id: c.code, label: c.name, symbol: c.symbol }));
  if (category === 'crypto') return C.searchCrypto(q).map(c => ({ id: c.symbol, label: c.name, symbol: c.symbol }));
  return Object.entries(C.CATEGORIES[category].units).map(([id, u]) => ({ id, label: u.label, symbol: u.symbol }));
}
function fillUnits(keep) {
  const prev = keep ? [$('fromUnit').value, $('toUnit').value] : (selected[category] || defaults[category]);
  const opts = unitOptions();
  [['fromUnit', prev[0]], ['toUnit', prev[1]]].forEach(([el, want]) => {
    $(el).innerHTML = '';
    if (!opts.length) {
      const o = document.createElement('option'); o.textContent = 'No matches'; $(el).appendChild(o); return;
    }
    opts.forEach(u => {
      const o = document.createElement('option');
      o.value = u.id; o.textContent = u.label + ' (' + u.symbol + ')';
      if (u.id === want) o.selected = true;
      $(el).appendChild(o);
    });
    if (!opts.some(u => u.id === want)) $(el).value = opts[0].id;
  });
}
function labelFor(id) {
  const u = C.CATEGORIES[category].units[id];
  return u ? { label: u.label, symbol: u.symbol } : { label: id, symbol: id };
}
function convertCurrent(amount, from, to) {
  if (category === 'currency') return C.convertFiat(amount, from, to, effectiveFiatRates());
  if (category === 'crypto') return C.convertCrypto(amount, from, to, cryptoPrices, effectiveFiatRates());
  return C.convert(category, amount, from, to, customRates);
}
function renderNigeria() {
  const show = category === 'currency' || category === 'crypto';
  $('nigeriaCard').hidden = !show;
  if (!show) return;
  const rates = effectiveFiatRates();
  const official = rates.NGN;
  const rows = [];
  const add = (label, value) => rows.push([label, value]);
  add('Official/market USD → NGN', official ? '₦' + C.formatNumber(official) : 'Rate unavailable from source');
  if (rates.GBP && official) add('Official/market GBP → NGN', '₦' + C.formatNumber(official / rates.GBP));
  if (rates.EUR && official) add('Official/market EUR → NGN', '₦' + C.formatNumber(official / rates.EUR));
  if (parallel) {
    add('Black market (parallel) indicator', '₦' + C.formatNumber(parallel.value) + ' per $' +
      (parallel.state === 'cached' ? ' (saved ' + fmtTime(parallel.updatedAt) + ')' : ''));
    const gap = C.rateGap(official, parallel.value);
    if (gap) add('Gap vs official', (gap.ngn >= 0 ? '+' : '') + '₦' + C.formatNumber(gap.ngn) +
      ' (' + (gap.pct >= 0 ? '+' : '') + gap.pct.toFixed(1) + '%)');
  } else {
    add('Black market (parallel) indicator', 'Parallel rate unavailable right now');
  }
  if (customRates.NGN > 0) add('Your saved rate', '₦' + C.formatNumber(customRates.NGN) + ' per $ (overrides official)');
  $('nigeriaList').innerHTML = '';
  rows.forEach(([label, value]) => {
    const li = document.createElement('li');
    li.innerHTML = '<span></span><b></b>';
    li.children[0].textContent = label; li.children[1].textContent = value;
    $('nigeriaList').appendChild(li);
  });
  $('nigeriaNote').textContent = 'Official/market rate is the daily reference rate (ExchangeRate-API / central banks), ' +
    'not a specific bank board rate. Parallel-market indicator is from P2P USDT ads — street cash rates vary by ' +
    'city/dealer and are usually a little lower. Confirm before transacting.';
}
function update(record) {
  const amount = parseFloat($('amount').value);
  const from = $('fromUnit').value, to = $('toUnit').value;
  const cat = C.CATEGORIES[category];
  const isRates = category === 'currency' || category === 'crypto';
  selected[category] = [from, to];
  $('ratesBar').hidden = !isRates;
  $('searchLabel').textContent = category === 'crypto' ? 'Search coins' : 'Search currencies';
  $('unitSearch').placeholder = category === 'crypto' ? 'Search coin by name or symbol…' : 'Search currency by name or code…';
  if (isRates) $('ratesStatus').textContent = ratesStatusText();
  $('currencyNote').hidden = category !== 'currency';
  $('rateEditor').hidden = category !== 'currency';
  if (category === 'currency') {
    $('currencyNote').textContent = ratesStatusText() + '. Source per rate: ExchangeRate-API, filled by Frankfurter central-bank rates.';
    $('customRate').value = customRates.NGN || '';
    $('customRate').placeholder = fiat.rates.NGN ? String(Math.round(fiat.rates.NGN)) : '';
  }
  renderNigeria();
  if (!Number.isFinite(amount)) { $('result').textContent = '—'; $('formula').textContent = 'Enter a number.'; $('allList').innerHTML = ''; return; }
  let value;
  try { value = convertCurrent(amount, from, to); }
  catch (e) {
    $('result').textContent = 'Rate unavailable';
    $('formula').textContent = 'Rate unavailable from source for ' + from + ' → ' + to + '. Try Refresh, or pick another ' +
      (category === 'crypto' ? 'coin.' : 'currency.');
    $('allList').innerHTML = ''; return;
  }
  const text = C.formatNumber(value) + ' ' + labelFor(to).symbol;
  $('result').textContent = text;
  $('formula').textContent = C.formatNumber(amount) + ' ' + labelFor(from).symbol + ' = ' + text;
  if (category === 'crypto' && (from === 'USDT' || from === 'USDC')) {
    try {
      const ngn = C.convertCrypto(amount, from, 'NGN', cryptoPrices, effectiveFiatRates());
      $('formula').textContent += ' · ₦' + C.formatNumber(ngn) + ' at official rate';
      if (from === 'USDT' && parallel) $('formula').textContent +=
        ' · ₦' + C.formatNumber(amount * parallel.value) + ' at parallel indicator';
    } catch (e) { /* NGN line is extra context only */ }
  }
  $('allTitle').textContent = category === 'currency' ? 'Major currencies'
    : category === 'crypto' ? 'All coins + USD/NGN' : cat.label + ' — in every unit';
  $('allList').innerHTML = '';
  let rows;
  if (category === 'currency') {
    const ids = [...new Set([...C.MAJOR_CURRENCIES, from, to])];
    rows = ids.map(id => {
      let v = null; try { v = C.convertFiat(amount, from, id, effectiveFiatRates()); } catch (e) { v = null; }
      const c = C.CURRENCY_BY_CODE[id];
      return { label: c.name + ' (' + id + ')', symbol: c.symbol, value: v };
    });
  } else if (category === 'crypto') {
    rows = C.searchCrypto('').map(c => {
      let v = null; try { v = C.convertCrypto(amount, from, c.symbol, cryptoPrices, effectiveFiatRates()); } catch (e) { v = null; }
      return { label: c.name + ' (' + c.symbol + ')', symbol: c.symbol === 'NGN' ? '₦' : c.symbol === 'USD' ? '$' : c.symbol, value: v };
    });
  } else {
    rows = C.convertAll(category, amount, from, customRates);
  }
  rows.forEach(row => {
    const li = document.createElement('li');
    li.innerHTML = '<span></span><b></b>';
    li.children[0].textContent = row.label;
    li.children[1].textContent = row.value === null ? 'Rate unavailable from source'
      : C.formatNumber(row.value) + ' ' + row.symbol;
    $('allList').appendChild(li);
  });
  if (record) {
    const entry = $('formula').textContent;
    if (history[0] !== entry) {
      const pass = (() => { try { return (JSON.parse(localStorage.getItem('ochagwu_reward_pass') || '{}').until || 0) > Date.now(); } catch (e) { return false; } })();
      history = [entry, ...history].slice(0, isPremium() ? 200 : (pass ? 50 : 8)); // Premium 200, Pro Pass 50, free 8
      localStorage.setItem('ouc-history', JSON.stringify(history));
    }
    renderHistory();
  }
}
function renderHistory() {
  $('history').innerHTML = history.length ? '' : '<li>No conversions yet.</li>';
  history.forEach(h => {
    const li = document.createElement('li');
    const star = document.createElement('button');
    const fav = favourites.includes(h);
    star.textContent = fav ? '⭐' : '☆';
    star.title = isPremium() ? 'Pin as favourite (Premium)' : 'Favourites are a Premium feature';
    star.setAttribute('aria-label', star.title);
    star.onclick = () => {
      if (!isPremium()) { $('formula').textContent = '⭐ Favourites are Premium — tap Buy Premium below. Nothing charged today.'; return; }
      favourites = fav ? favourites.filter(f => f !== h) : [h, ...favourites].slice(0, 50);
      localStorage.setItem('ouc-favourites', JSON.stringify(favourites)); renderHistory();
    };
    li.appendChild(star);
    li.appendChild(document.createTextNode(' ' + h));
    $('history').appendChild(li);
  });
  let bar = document.getElementById('premiumBar');
  if (!bar) {
    bar = document.createElement('div'); bar.id = 'premiumBar';
    const btn = document.createElement('button');
    btn.textContent = '⬇ Export history CSV (Premium)';
    btn.onclick = () => {
      if (!isPremium()) { $('formula').textContent = '⬇ CSV export is Premium — tap Buy Premium below. Nothing charged today.'; return; }
      const csv = 'conversion\n' + history.map(h => '"' + h.replace(/"/g, '""') + '"').join('\n');
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
      a.download = 'ochagwu-conversions.csv'; a.click(); URL.revokeObjectURL(a.href);
    };
    bar.appendChild(btn);
    $('history').parentNode.appendChild(bar);
  }
}
['amount', 'fromUnit', 'toUnit'].forEach(id => $(id).addEventListener('input', () => update(false)));
['fromUnit', 'toUnit'].forEach(id => $(id).addEventListener('change', () => update(true)));
$('amount').addEventListener('change', () => update(true));
$('unitSearch').addEventListener('input', () => { fillUnits(true); update(false); });
$('refreshBtn').onclick = () => refreshRates(true);
$('swapBtn').onclick = () => {
  const a = $('fromUnit').value; $('fromUnit').value = $('toUnit').value; $('toUnit').value = a; update(true);
};
$('copyBtn').onclick = async () => {
  try { await navigator.clipboard.writeText($('formula').textContent); $('copyBtn').textContent = '✅ Copied'; }
  catch (e) { $('copyBtn').textContent = 'Copy unavailable'; }
  setTimeout(() => { $('copyBtn').textContent = '📋 Copy result'; }, 1600);
  if (window.OchagwuAds) window.OchagwuAds.naturalBreak(); // sparse interstitial, free only
};
$('clearBtn').onclick = () => { history = []; localStorage.removeItem('ouc-history'); renderHistory(); };
$('saveRateBtn').onclick = () => {
  const r = parseFloat($('customRate').value);
  if (r > 0) { customRates.NGN = r; localStorage.setItem('ouc-rates', JSON.stringify(customRates)); update(true); }
  else if ($('customRate').value === '') { delete customRates.NGN; localStorage.setItem('ouc-rates', JSON.stringify(customRates)); update(true); }
};
$('themeBtn').onclick = () => {
  document.body.classList.toggle('dark');
  localStorage.setItem('ouc-theme', document.body.classList.contains('dark') ? 'dark' : 'light');
};
// Crypto prices refresh every 60s only while the Crypto screen is visible.
setInterval(() => {
  if (category === 'crypto' && !document.hidden && !refreshing) {
    fetchCrypto().then(() => { saveCache(); update(false); }).catch(() => {});
  }
}, 60000);
loadCache();
fillChips(); fillUnits(); update(false); renderHistory();
refreshRates(false);
