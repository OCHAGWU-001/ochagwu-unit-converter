/* OCHAGWU Unit Converter core — pure, offline, testable.
   Author: Isaac Ochagwu Ijachi. No network, no tracking. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ConverterCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  // factor = how many base units one of this unit equals.
  const CATEGORIES = {
    length: { label: 'Length', icon: '📏', base: 'm', units: {
      mm:{label:'Millimetre',symbol:'mm',factor:0.001}, cm:{label:'Centimetre',symbol:'cm',factor:0.01},
      m:{label:'Metre',symbol:'m',factor:1}, km:{label:'Kilometre',symbol:'km',factor:1000},
      in:{label:'Inch',symbol:'in',factor:0.0254}, ft:{label:'Foot',symbol:'ft',factor:0.3048},
      yd:{label:'Yard',symbol:'yd',factor:0.9144}, mi:{label:'Mile',symbol:'mi',factor:1609.344},
      nmi:{label:'Nautical mile',symbol:'nmi',factor:1852} } },
    mass: { label: 'Mass', icon: '⚖️', base: 'kg', units: {
      mg:{label:'Milligram',symbol:'mg',factor:1e-6}, g:{label:'Gram',symbol:'g',factor:0.001},
      kg:{label:'Kilogram',symbol:'kg',factor:1}, t:{label:'Tonne',symbol:'t',factor:1000},
      oz:{label:'Ounce',symbol:'oz',factor:0.028349523125}, lb:{label:'Pound',symbol:'lb',factor:0.45359237},
      st:{label:'Stone',symbol:'st',factor:6.35029318} } },
    temperature: { label: 'Temperature', icon: '🌡️', base: 'c', units: {
      c:{label:'Celsius',symbol:'°C'}, f:{label:'Fahrenheit',symbol:'°F'}, k:{label:'Kelvin',symbol:'K'} } },
    area: { label: 'Area', icon: '⬛', base: 'm2', units: {
      cm2:{label:'Square centimetre',symbol:'cm²',factor:0.0001}, m2:{label:'Square metre',symbol:'m²',factor:1},
      ha:{label:'Hectare',symbol:'ha',factor:10000}, km2:{label:'Square kilometre',symbol:'km²',factor:1e6},
      acre:{label:'Acre',symbol:'ac',factor:4046.8564224}, ft2:{label:'Square foot',symbol:'ft²',factor:0.09290304},
      mi2:{label:'Square mile',symbol:'mi²',factor:2589988.110336} } },
    volume: { label: 'Volume', icon: '🧪', base: 'l', units: {
      ml:{label:'Millilitre',symbol:'ml',factor:0.001}, l:{label:'Litre',symbol:'L',factor:1},
      m3:{label:'Cubic metre',symbol:'m³',factor:1000}, tsp:{label:'Teaspoon (US)',symbol:'tsp',factor:0.00492892159375},
      tbsp:{label:'Tablespoon (US)',symbol:'tbsp',factor:0.01478676478125}, cup:{label:'Cup (US)',symbol:'cup',factor:0.2365882365},
      gal:{label:'Gallon (US)',symbol:'gal',factor:3.785411784} } },
    speed: { label: 'Speed', icon: '🚀', base: 'ms', units: {
      ms:{label:'Metres / second',symbol:'m/s',factor:1}, kmh:{label:'Kilometres / hour',symbol:'km/h',factor:1/3.6},
      mph:{label:'Miles / hour',symbol:'mph',factor:0.44704}, kn:{label:'Knot',symbol:'kn',factor:1852/3600},
      fts:{label:'Feet / second',symbol:'ft/s',factor:0.3048} } },
    time: { label: 'Time', icon: '⏱️', base: 's', units: {
      ms:{label:'Millisecond',symbol:'ms',factor:0.001}, s:{label:'Second',symbol:'s',factor:1},
      min:{label:'Minute',symbol:'min',factor:60}, h:{label:'Hour',symbol:'h',factor:3600},
      day:{label:'Day',symbol:'d',factor:86400}, week:{label:'Week',symbol:'wk',factor:604800},
      year:{label:'Year (365.25 d)',symbol:'yr',factor:31557600} } },
    data: { label: 'Data', icon: '💾', base: 'b', units: {
      b:{label:'Byte',symbol:'B',factor:1}, kb:{label:'Kilobyte',symbol:'KB',factor:1e3},
      mb:{label:'Megabyte',symbol:'MB',factor:1e6}, gb:{label:'Gigabyte',symbol:'GB',factor:1e9},
      tb:{label:'Terabyte',symbol:'TB',factor:1e12}, kib:{label:'Kibibyte',symbol:'KiB',factor:1024},
      mib:{label:'Mebibyte',symbol:'MiB',factor:1048576}, gib:{label:'Gibibyte',symbol:'GiB',factor:1073741824} } },
    energy: { label: 'Energy', icon: '⚡', base: 'j', units: {
      j:{label:'Joule',symbol:'J',factor:1}, kj:{label:'Kilojoule',symbol:'kJ',factor:1000},
      cal:{label:'Calorie',symbol:'cal',factor:4.184}, kcal:{label:'Kilocalorie',symbol:'kcal',factor:4184},
      wh:{label:'Watt-hour',symbol:'Wh',factor:3600}, kwh:{label:'Kilowatt-hour',symbol:'kWh',factor:3600000} } },
    pressure: { label: 'Pressure', icon: '🎈', base: 'pa', units: {
      pa:{label:'Pascal',symbol:'Pa',factor:1}, kpa:{label:'Kilopascal',symbol:'kPa',factor:1000},
      bar:{label:'Bar',symbol:'bar',factor:100000}, atm:{label:'Atmosphere',symbol:'atm',factor:101325},
      psi:{label:'Pounds / sq in',symbol:'psi',factor:6894.757293168}, mmhg:{label:'Millimetre of mercury',symbol:'mmHg',factor:133.322387415} } },
    currency: { label: 'Currency', icon: '💱', base: 'usd', units: {
      usd:{label:'US dollar',symbol:'$',rate:1}, ngn:{label:'Nigerian naira',symbol:'₦',rate:1450},
      eur:{label:'Euro',symbol:'€',rate:0.92}, gbp:{label:'British pound',symbol:'£',rate:0.79},
      ghs:{label:'Ghana cedi',symbol:'GH₵',rate:15.5}, kes:{label:'Kenyan shilling',symbol:'KSh',rate:129},
      zar:{label:'South African rand',symbol:'R',rate:18.2}, cad:{label:'Canadian dollar',symbol:'CA$',rate:1.36},
      aud:{label:'Australian dollar',symbol:'A$',rate:1.52}, jpy:{label:'Japanese yen',symbol:'¥',rate:155},
      cny:{label:'Chinese yuan',symbol:'¥',rate:7.25}, inr:{label:'Indian rupee',symbol:'₹',rate:84},
      aed:{label:'UAE dirham',symbol:'د.إ',rate:3.6725} } },
  };
  const CURRENCY_SNAPSHOT_DATE = '21 December 2026';

  function getCategory(id) {
    const c = CATEGORIES[id];
    if (!c) throw new Error('Unknown category: ' + id);
    return c;
  }
  function tempToC(v, from) { return from === 'c' ? v : from === 'f' ? (v - 32) * 5 / 9 : v - 273.15; }
  function cToTemp(c, to) { return to === 'c' ? c : to === 'f' ? c * 9 / 5 + 32 : c + 273.15; }

  function convert(categoryId, value, fromId, toId, customRates) {
    const cat = getCategory(categoryId);
    const from = cat.units[fromId], to = cat.units[toId];
    if (!from) throw new Error('Unknown unit: ' + fromId);
    if (!to) throw new Error('Unknown unit: ' + toId);
    const v = Number(value);
    if (!Number.isFinite(v)) throw new Error('Value must be a finite number');
    if (categoryId === 'temperature') return cToTemp(tempToC(v, fromId), toId);
    if (categoryId === 'currency') {
      const rates = Object.assign({}, ...Object.entries(cat.units).map(([k, u]) => ({ [k]: u.rate })), customRates || {});
      if (!(rates[fromId] > 0) || !(rates[toId] > 0)) throw new Error('Exchange rate must be positive');
      return v / rates[fromId] * rates[toId];
    }
    return v * from.factor / to.factor;
  }

  function convertAll(categoryId, value, fromId, customRates) {
    const cat = getCategory(categoryId);
    return Object.keys(cat.units).map(id => ({
      id, label: cat.units[id].label, symbol: cat.units[id].symbol,
      value: convert(categoryId, value, fromId, id, customRates),
    }));
  }

  function formatNumber(v) {
    if (!Number.isFinite(v)) return '—';
    if (v === 0) return '0';
    const a = Math.abs(v);
    if (a >= 1e12 || a < 1e-6) return v.toExponential(6).replace(/\.?0+e/, 'e');
    const s = v.toLocaleString('en-US', { maximumFractionDigits: a >= 100 ? 4 : 8 });
    return s;
  }

  return { CATEGORIES, CURRENCY_SNAPSHOT_DATE, convert, convertAll, formatNumber };
});
