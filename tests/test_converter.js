'use strict';
const assert = require('node:assert');
const C = require('../converter-core.js');
const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps * Math.max(1, Math.abs(b)), `${a} != ${b}`);
let n = 0; const t = fn => { fn(); n++; };

t(() => near(C.convert('length', 1, 'mi', 'km'), 1.609344));
t(() => near(C.convert('length', 100, 'cm', 'm'), 1));
t(() => near(C.convert('mass', 1, 'lb', 'kg'), 0.45359237));
t(() => near(C.convert('temperature', 100, 'c', 'f'), 212));
t(() => near(C.convert('temperature', 32, 'f', 'c'), 0));
t(() => near(C.convert('temperature', 0, 'c', 'k'), 273.15));
t(() => near(C.convert('area', 1, 'ha', 'm2'), 10000));
t(() => near(C.convert('volume', 1, 'gal', 'l'), 3.785411784));
t(() => near(C.convert('speed', 100, 'kmh', 'mph'), 62.1371192237334, 1e-9));
t(() => near(C.convert('time', 1, 'week', 'h'), 168));
t(() => near(C.convert('data', 1, 'gib', 'mib'), 1024));
t(() => near(C.convert('energy', 1, 'kwh', 'j'), 3600000));
t(() => near(C.convert('pressure', 1, 'atm', 'kpa'), 101.325));
t(() => near(C.convert('currency', 1, 'USD', 'NGN'), C.SNAPSHOT_RATES_USD.NGN));
t(() => near(C.convert('currency', 1500, 'NGN', 'USD', { NGN: 1500 }), 1));
t(() => { const all = C.convertAll('length', 1, 'm'); assert.strictEqual(all.length, 9); });
t(() => assert.strictEqual(C.formatNumber(0), '0'));
t(() => assert.throws(() => C.convert('length', 'x', 'm', 'km')));
t(() => assert.throws(() => C.convert('nope', 1, 'm', 'km')));
t(() => assert.throws(() => C.convert('currency', 1, 'USD', 'XXX', {})));
t(() => { // round-trip every linear category
  for (const [catId, cat] of Object.entries(C.CATEGORIES)) {
    const ids = Object.keys(cat.units);
    const ctx = catId === 'crypto' ? { prices: { BTC: 50000, ETH: 2000 }, fiatRates: { NGN: 1400 } } : undefined;
    const back = C.convert(catId, C.convert(catId, 7.5, ids[0], ids[1], ctx), ids[1], ids[0], ctx);
    near(back, 7.5, 1e-9);
  }
});
t(() => { // accent-free typing finds accented currency names
  assert.ok(C.searchCurrencies('colon').some(c => c.code === 'CRC'), 'colon -> CRC');
  assert.ok(C.searchCurrencies('sao tome').some(c => c.code === 'STN'), 'sao tome -> STN');
  assert.ok(C.searchCurrencies('cordoba').some(c => c.code === 'NIO'), 'cordoba -> NIO');
  assert.ok(C.searchCurrencies('krona').some(c => c.code === 'ISK'), 'krona -> ISK');
  assert.ok(C.searchCurrencies('COLÓN').some(c => c.code === 'CRC'), 'accented query still works');
  assert.ok(C.searchCurrencies('naira').some(c => c.code === 'NGN'), 'plain search unchanged');
});
t(() => { // formatNumber promotes at the trillion rounding boundary
  assert.ok(C.formatNumber(999999999999.9).includes('e'), C.formatNumber(999999999999.9));
  assert.strictEqual(C.formatNumber(1500), '1,500');
});
t(() => { // prototype keys are not categories/units (1 Jan 2027)
  assert.throws(() => C.convert('__proto__', 1, 'm', 'km'));
  assert.throws(() => C.convert('length', 1, 'constructor', 'km'));
  assert.ok(Array.isArray(C.searchCurrencies('x'.repeat(5000))));
});
console.log(`All ${n} tests passed.`);
