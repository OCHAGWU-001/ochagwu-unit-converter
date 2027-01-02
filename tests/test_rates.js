'use strict';
/* v1.2 live-rates logic tests — offline, deterministic fixtures. */
const assert = require('node:assert');
const C = require('../converter-core.js');
const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps * Math.max(1, Math.abs(b)), `${a} != ${b}`);
let n = 0; const t = fn => { fn(); n++; };

// Bundled list + crypto list shape
t(() => assert.ok(C.ISO_CURRENCIES.length >= 180, 'ISO list >=180'));
t(() => assert.strictEqual(new Set(C.ISO_CURRENCIES.map(c => c.code)).size, C.ISO_CURRENCIES.length, 'no dup codes'));
t(() => assert.strictEqual(C.CRYPTO_LIST.length, 41));
t(() => { const s = C.CRYPTO_LIST.map(c => c.symbol);
  assert.ok(s.indexOf('USDT') < 5 && s.indexOf('USDC') < 5, 'USDT/USDC pinned near top'); });

// Search
t(() => assert.deepStrictEqual(C.searchCurrencies('naira').map(c => c.code), ['NGN']));
t(() => assert.deepStrictEqual(C.searchCurrencies('NGN').map(c => c.code), ['NGN']));
t(() => assert.ok(C.searchCurrencies('yen').some(c => c.code === 'JPY')));
t(() => assert.ok(C.searchCrypto('bitcoin').some(c => c.symbol === 'BTC')));
t(() => assert.ok(C.searchCrypto('BTC').some(c => c.symbol === 'BTC')));
t(() => assert.strictEqual(C.searchCurrencies('zzzz').length, 0));
t(() => assert.strictEqual(C.searchCurrencies('')[0].code, 'NGN', 'NGN first in picker'));

// Fiat maths
const rates = { USD: 1, NGN: 1400, EUR: 0.9, GBP: 0.8, JPY: 150 };
t(() => near(C.convertFiat(1, 'USD', 'NGN', rates), 1400));
t(() => near(C.convertFiat(1400, 'NGN', 'USD', rates), 1));
t(() => near(C.convertFiat(C.convertFiat(250, 'USD', 'NGN', rates), 'NGN', 'USD', rates), 250)); // round-trip
t(() => near(C.convertFiat(90, 'EUR', 'GBP', rates), 80)); // cross via USD
t(() => near(C.convertFiat(5, 'NGN', 'NGN', rates), 5)); // identity
t(() => assert.throws(() => C.convertFiat(1, 'USD', 'XXX', rates), /unavailable/));
t(() => assert.throws(() => C.convertFiat(1, 'USD', 'NGN', { NGN: 0, USD: 1 }) && C.convertFiat(1, 'USD', 'ZZZ', rates)));
t(() => near(C.convertFiat(1e9, 'USD', 'NGN', rates), 1.4e12));
t(() => near(C.convertFiat(0.0001, 'USD', 'NGN', rates), 0.14));

// Provider parsing + merge (er wins, frank fills)
const erFixture = { result: 'success', time_last_update_utc: 'Thu, 24 Dec 2026 00:02:31 +0000',
  rates: Object.fromEntries([['USD',1],['NGN',1398.9],['EUR',0.92],['GBP',0.79],
    ...Array.from({length:60},(_,i)=>['X'+i,1])].filter(([c])=>C.CURRENCY_BY_CODE[c]||c==='NGN')) };
t(() => { const er = C.parseErApi({ result:'success', rates: Object.fromEntries(
    C.ISO_CURRENCIES.slice(0,60).map(c=>[c.code, 2])) }); assert.strictEqual(er.rates.USD, 1); });
t(() => assert.throws(() => C.parseErApi(null)));
t(() => assert.throws(() => C.parseErApi({ result: 'error', rates: {} })));
t(() => assert.throws(() => C.parseErApi({ result: 'success', rates: { NGN: 1400 } }), /too few/));
t(() => assert.throws(() => C.parseFrankfurter({ not: 'array' })));
t(() => { const frank = C.parseFrankfurter([
    { date:'2026-12-24', base:'USD', quote:'KPW', rate:130 },
    { date:'2026-12-24', base:'USD', quote:'NGN', rate:1403.31 },
    { date:'2026-12-24', base:'USD', quote:'BTC', rate:0.00002 },
    ...C.ISO_CURRENCIES.slice(0,30).map(c=>({date:'2026-12-24',base:'USD',quote:c.code,rate:3})) ]);
  assert.strictEqual(frank.rates.KPW, 130); assert.strictEqual(frank.rates.BTC, undefined, 'crypto excluded from fiat'); });
t(() => { const er = { rates:{USD:1,NGN:1398.9}, source:'ExchangeRate-API' };
  const frank = { rates:{USD:1,NGN:1403.31,KPW:130}, dates:{KPW:'2026-12-24'}, source:'Frankfurter (central banks)' };
  const m = C.mergeFiatRates(er, frank);
  assert.strictEqual(m.rates.NGN, 1398.9, 'er wins'); assert.strictEqual(m.rates.KPW, 130, 'frank fills');
  assert.strictEqual(m.sources.KPW, 'Frankfurter (central banks)'); });
t(() => { const cov = C.fiatCoverage({ USD:1, NGN:1400 });
  assert.strictEqual(cov.covered, 2); assert.strictEqual(cov.total, C.ISO_CURRENCIES.length);
  assert.ok(cov.unavailable.includes('EUR')); });

// Crypto parsing + maths
t(() => { const p = C.parseBinance([{symbol:'BTCUSDT',price:'48520'},{symbol:'USDCUSDT',price:'1.0007'},{symbol:'FAKEUSDT',price:'1'}]);
  assert.strictEqual(p.BTC, 48520); assert.strictEqual(p.USDT, 1); assert.strictEqual(p.USDC, 1.0007);
  assert.strictEqual(p.FAKE, undefined); });
t(() => assert.throws(() => C.parseBinance(null)));
const prices = { BTC: 50000, ETH: 2000, USDT: 1, USDC: 1 };
t(() => near(C.convertCrypto(1, 'BTC', 'USD', prices, rates), 50000));
t(() => near(C.convertCrypto(1, 'BTC', 'NGN', prices, rates), 50000 * 1400));
t(() => near(C.convertCrypto(100, 'USDT', 'NGN', prices, rates), 140000));
t(() => near(C.convertCrypto(100, 'USDC', 'NGN', prices, rates), 140000));
t(() => near(C.convertCrypto(1, 'BTC', 'ETH', prices, rates), 25));
t(() => near(C.convertCrypto(3, 'ETH', 'ETH', prices, rates), 3));
t(() => assert.throws(() => C.convertCrypto(1, 'DOGE', 'USD', prices, rates), /unavailable/));

// Parallel indicator + gap
t(() => near(C.median([3,1,2]), 2));
t(() => near(C.median([1,2,3,4]), 2.5));
t(() => assert.strictEqual(C.median([]), null));
t(() => near(C.parallelIndicator([1462,1463,1464,2000], [1480,1470,1471,900]), (1463 + 1471) / 2, 1e-6));
t(() => assert.strictEqual(C.parallelIndicator([], []), null));
t(() => { const g = C.rateGap(1400, 1470); near(g.ngn, 70); near(g.pct, 5); });
t(() => assert.strictEqual(C.rateGap(0, 1470), null));

// convertAll tolerates unavailable rows (currency majors snapshot)
t(() => { const rows = C.convertAll('currency', 1, 'USD', {});
  assert.ok(rows.length >= 180);
  assert.ok(rows.find(r => r.id === 'NGN').value > 0);
  assert.strictEqual(rows.find(r => r.id === 'XXX').value, null); });

// Formatting extremes
t(() => assert.strictEqual(C.formatNumber(0), '0'));
t(() => assert.ok(C.formatNumber(1e9).includes('1,000,000,000')));
t(() => assert.ok(!C.formatNumber(0.0001).includes('e')));

// mergeFiatRates hardening (2 Jan 2027): corrupt entries cannot merge
t(() => {
  const bad = JSON.parse('{"__proto__":{"polluted":1},"NGN":-5,"EUR":"x","GBP":0.8}');
  const m = C.mergeFiatRates({ rates: bad, source: 'bad' }, null);
  assert.strictEqual({}.polluted, undefined);
  assert.strictEqual(m.rates.NGN, undefined);
  assert.strictEqual(m.rates.EUR, undefined);
  assert.strictEqual(m.rates.GBP, 0.8);
});
console.log(`rates tests: ALL PASS (${n} checks)`);
