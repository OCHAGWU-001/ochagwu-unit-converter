'use strict';
/* v1.2 live-fetch smoke test — hits the real free sources (no keys).
   Run: node tests/live_smoke.js   (not part of the offline suite) */
const C = require('../converter-core.js');
(async () => {
  const erJson = await (await fetch('https://open.er-api.com/v6/latest/USD',{cache:'no-store'})).json();
  const er = C.parseErApi(erJson);
  console.log('ExchangeRate-API OK:', Object.keys(er.rates).length, 'rates, NGN', er.rates.NGN, er.updatedUtc);

  const frankJson = await (await fetch('https://api.frankfurter.dev/v2/rates?base=USD',{cache:'no-store'})).json();
  const frank = C.parseFrankfurter(frankJson);
  console.log('Frankfurter OK:', Object.keys(frank.rates).length, 'fiat rates, NGN', frank.rates.NGN, 'KPW', frank.rates.KPW);

  const merged = C.mergeFiatRates(er, frank);
  const cov = C.fiatCoverage(merged.rates);
  console.log('Coverage:', cov.covered, 'of', cov.total, 'bundled currencies; unavailable:', cov.unavailable.join(', ') || 'none');

  const symbols = C.CRYPTO_LIST.filter(c => c.symbol !== 'USDT').map(c => c.symbol + 'USDT');
  const binJson = await (await fetch('https://data-api.binance.vision/api/v3/ticker/price?symbols=' +
    encodeURIComponent(JSON.stringify(symbols)))).json();
  const prices = C.parseBinance(binJson);
  const missing = C.CRYPTO_LIST.filter(c => !(prices[c.symbol] > 0)).map(c => c.symbol);
  console.log('Binance OK:', Object.keys(prices).length, 'of', C.CRYPTO_LIST.length, 'coins; missing:', missing.join(', ') || 'none');
  console.log('BTC $' + prices.BTC, 'ETH $' + prices.ETH, 'USDT $' + prices.USDT, 'USDC $' + prices.USDC);
  if (missing.length) process.exitCode = 1;

  try {
    const side = async s => {
      const res = await fetch('https://api2.bybit.com/fiat/otc/item/online', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tokenId: 'USDT', currencyId: 'NGN', payment: [], side: s, size: '20', page: '1', amount: '' }),
      });
      const json = await res.json();
      return ((json.result || {}).items || [])
        .filter(i => Number(i.recentExecuteRate) >= 95 && Number(i.recentOrderNum) >= 50)
        .map(i => Number(i.price)).filter(p => p > 0);
    };
    const [buy, sell] = await Promise.all([side('1'), side('0')]);
    console.log('Bybit P2P indicator:', C.parallelIndicator(buy, sell), '(buy ads', buy.length, 'sell ads', sell.length + ')');
  } catch (e) {
    console.log('Bybit P2P indicator unavailable from this network:', e.message);
  }
})().catch(e => { console.error('LIVE SMOKE FAILED:', e.message); process.exit(1); });
