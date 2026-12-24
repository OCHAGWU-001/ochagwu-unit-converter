'use strict';
const C = window.ConverterCore;
const $ = id => document.getElementById(id);
let category = localStorage.getItem('ouc-category') || 'length';
let customRates = {};
try { customRates = JSON.parse(localStorage.getItem('ouc-rates') || '{}'); } catch (e) { customRates = {}; }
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
  pressure:['bar','psi'], currency:['usd','ngn'] };

function fillChips() {
  $('chips').innerHTML = '';
  Object.entries(C.CATEGORIES).forEach(([id, cat]) => {
    const b = document.createElement('button');
    b.textContent = cat.icon + ' ' + cat.label;
    b.setAttribute('aria-pressed', String(id === category));
    b.onclick = () => { category = id; localStorage.setItem('ouc-category', id); fillChips(); fillUnits(); update(true); };
    $('chips').appendChild(b);
  });
}
function fillUnits() {
  const cat = C.CATEGORIES[category];
  const [df, dt] = defaults[category];
  [['fromUnit', df], ['toUnit', dt]].forEach(([el, def]) => {
    $(el).innerHTML = '';
    Object.entries(cat.units).forEach(([id, u]) => {
      const o = document.createElement('option');
      o.value = id; o.textContent = u.label + ' (' + u.symbol + ')';
      if (id === def) o.selected = true;
      $(el).appendChild(o);
    });
  });
}
function update(record) {
  const amount = parseFloat($('amount').value);
  const from = $('fromUnit').value, to = $('toUnit').value;
  const cat = C.CATEGORIES[category];
  const isCurrency = category === 'currency';
  $('currencyNote').hidden = !isCurrency;
  $('rateEditor').hidden = !isCurrency;
  if (isCurrency) {
    $('currencyNote').textContent = 'Indicative offline snapshot dated ' + C.CURRENCY_SNAPSHOT_DATE +
      ' — not a live rate. Check a bank or bureau before transacting.';
    $('customRate').value = customRates.ngn || cat.units.ngn.rate;
  }
  if (!Number.isFinite(amount)) { $('result').textContent = '—'; $('formula').textContent = 'Enter a number.'; $('allList').innerHTML = ''; return; }
  const value = C.convert(category, amount, from, to, customRates);
  const text = C.formatNumber(value) + ' ' + cat.units[to].symbol;
  $('result').textContent = text;
  $('formula').textContent = C.formatNumber(amount) + ' ' + cat.units[from].symbol + ' = ' + text;
  $('allTitle').textContent = cat.label + ' — in every unit';
  $('allList').innerHTML = '';
  C.convertAll(category, amount, from, customRates).forEach(row => {
    const li = document.createElement('li');
    li.innerHTML = '<span></span><b></b>';
    li.children[0].textContent = row.label;
    li.children[1].textContent = C.formatNumber(row.value) + ' ' + row.symbol;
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
  if (r > 0) { customRates.ngn = r; localStorage.setItem('ouc-rates', JSON.stringify(customRates)); update(true); }
};
$('themeBtn').onclick = () => {
  document.body.classList.toggle('dark');
  localStorage.setItem('ouc-theme', document.body.classList.contains('dark') ? 'dark' : 'light');
};
fillChips(); fillUnits(); update(false); renderHistory();
