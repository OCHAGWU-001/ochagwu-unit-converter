/* OCHAGWU Unit Converter core v1.3 — pure, testable conversion + rates logic.
   Author: Isaac Ochagwu Ijachi. Network fetching lives in app.js; this file
   only parses/validates provider payloads and does the maths. Rates are
   never invented: a code with no source rate is "unavailable". */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ConverterCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  // Full bundled currency list: ISO 4217 active codes plus quoted offshore /
  // pegged / metal codes the rate sources publish (189 entries).
  // Searchable by code or name; a code with no live rate shows unavailable.
  const ISO_CURRENCIES = [
    {code:'AED',name:"United Arab Emirates Dirham",symbol:"AED"},
    {code:'AFN',name:"Afghan Afghani",symbol:"؋"},
    {code:'ALL',name:"Albanian Lek",symbol:"ALL"},
    {code:'AMD',name:"Armenian Dram",symbol:"֏"},
    {code:'ANG',name:"Netherlands Antillean Guilder",symbol:"ANG"},
    {code:'AOA',name:"Angolan Kwanza",symbol:"Kz"},
    {code:'ARS',name:"Argentine Peso",symbol:"$"},
    {code:'AUD',name:"Australian Dollar",symbol:"$"},
    {code:'AWG',name:"Aruban Florin",symbol:"AWG"},
    {code:'AZN',name:"Azerbaijani Manat",symbol:"₼"},
    {code:'BAM',name:"Bosnia-Herzegovina Convertible Mark",symbol:"KM"},
    {code:'BBD',name:"Barbadian Dollar",symbol:"$"},
    {code:'BDT',name:"Bangladeshi Taka",symbol:"৳"},
    {code:'BGN',name:"Bulgarian Lev",symbol:"BGN"},
    {code:'BHD',name:"Bahraini Dinar",symbol:"BHD"},
    {code:'BIF',name:"Burundian Franc",symbol:"BIF"},
    {code:'BMD',name:"Bermudan Dollar",symbol:"$"},
    {code:'BND',name:"Brunei Dollar",symbol:"$"},
    {code:'BOB',name:"Bolivian Boliviano",symbol:"Bs"},
    {code:'BOV',name:"Bolivian Mvdol",symbol:"BOV"},
    {code:'BRL',name:"Brazilian Real",symbol:"R$"},
    {code:'BSD',name:"Bahamian Dollar",symbol:"$"},
    {code:'BTN',name:"Bhutanese Ngultrum",symbol:"BTN"},
    {code:'BWP',name:"Botswanan Pula",symbol:"P"},
    {code:'BYN',name:"Belarusian Ruble",symbol:"BYN"},
    {code:'BZD',name:"Belize Dollar",symbol:"$"},
    {code:'CAD',name:"Canadian Dollar",symbol:"$"},
    {code:'CDF',name:"Congolese Franc",symbol:"CDF"},
    {code:'CHE',name:"WIR Euro",symbol:"CHE"},
    {code:'CHF',name:"Swiss Franc",symbol:"CHF"},
    {code:'CHW',name:"WIR Franc",symbol:"CHW"},
    {code:'CLF',name:"Chilean Unit of Account (UF)",symbol:"CLF"},
    {code:'CLP',name:"Chilean Peso",symbol:"$"},
    {code:'CNH',name:"Chinese Yuan (offshore)",symbol:"CNH"},
    {code:'CNY',name:"Chinese Yuan",symbol:"¥"},
    {code:'COP',name:"Colombian Peso",symbol:"$"},
    {code:'COU',name:"Colombian Real Value Unit",symbol:"COU"},
    {code:'CRC',name:"Costa Rican Colón",symbol:"₡"},
    {code:'CUC',name:"Cuban Convertible Peso",symbol:"$"},
    {code:'CUP',name:"Cuban Peso",symbol:"$"},
    {code:'CVE',name:"Cape Verdean Escudo",symbol:"CVE"},
    {code:'CZK',name:"Czech Koruna",symbol:"Kč"},
    {code:'DJF',name:"Djiboutian Franc",symbol:"DJF"},
    {code:'DKK',name:"Danish Krone",symbol:"kr"},
    {code:'DOP',name:"Dominican Peso",symbol:"$"},
    {code:'DZD',name:"Algerian Dinar",symbol:"DZD"},
    {code:'EGP',name:"Egyptian Pound",symbol:"E£"},
    {code:'ERN',name:"Eritrean Nakfa",symbol:"ERN"},
    {code:'ETB',name:"Ethiopian Birr",symbol:"ETB"},
    {code:'EUR',name:"Euro",symbol:"€"},
    {code:'FJD',name:"Fijian Dollar",symbol:"$"},
    {code:'FKP',name:"Falkland Islands Pound",symbol:"£"},
    {code:'FOK',name:"Faroese Króna",symbol:"FOK"},
    {code:'GBP',name:"British Pound",symbol:"£"},
    {code:'GEL',name:"Georgian Lari",symbol:"₾"},
    {code:'GGP',name:"Guernsey Pound",symbol:"GGP"},
    {code:'GHS',name:"Ghanaian Cedi",symbol:"GH₵"},
    {code:'GIP',name:"Gibraltar Pound",symbol:"£"},
    {code:'GMD',name:"Gambian Dalasi",symbol:"GMD"},
    {code:'GNF',name:"Guinean Franc",symbol:"FG"},
    {code:'GTQ',name:"Guatemalan Quetzal",symbol:"Q"},
    {code:'GYD',name:"Guyanaese Dollar",symbol:"$"},
    {code:'HKD',name:"Hong Kong Dollar",symbol:"$"},
    {code:'HNL',name:"Honduran Lempira",symbol:"L"},
    {code:'HRK',name:"Croatian Kuna",symbol:"kn"},
    {code:'HTG',name:"Haitian Gourde",symbol:"HTG"},
    {code:'HUF',name:"Hungarian Forint",symbol:"Ft"},
    {code:'IDR',name:"Indonesian Rupiah",symbol:"Rp"},
    {code:'ILS',name:"Israeli New Shekel",symbol:"₪"},
    {code:'IMP',name:"Isle of Man Pound",symbol:"IMP"},
    {code:'INR',name:"Indian Rupee",symbol:"₹"},
    {code:'IQD',name:"Iraqi Dinar",symbol:"IQD"},
    {code:'IRR',name:"Iranian Rial",symbol:"IRR"},
    {code:'ISK',name:"Icelandic Króna",symbol:"kr"},
    {code:'JEP',name:"Jersey Pound",symbol:"JEP"},
    {code:'JMD',name:"Jamaican Dollar",symbol:"$"},
    {code:'JOD',name:"Jordanian Dinar",symbol:"JOD"},
    {code:'JPY',name:"Japanese Yen",symbol:"¥"},
    {code:'KES',name:"Kenyan Shilling",symbol:"KES"},
    {code:'KGS',name:"Kyrgyz Som",symbol:"⃀"},
    {code:'KHR',name:"Cambodian Riel",symbol:"៛"},
    {code:'KID',name:"Kiribati Dollar",symbol:"KID"},
    {code:'KMF',name:"Comorian Franc",symbol:"CF"},
    {code:'KPW',name:"North Korean Won",symbol:"₩"},
    {code:'KRW',name:"South Korean Won",symbol:"₩"},
    {code:'KWD',name:"Kuwaiti Dinar",symbol:"KWD"},
    {code:'KYD',name:"Cayman Islands Dollar",symbol:"$"},
    {code:'KZT',name:"Kazakhstani Tenge",symbol:"₸"},
    {code:'LAK',name:"Laotian Kip",symbol:"₭"},
    {code:'LBP',name:"Lebanese Pound",symbol:"L£"},
    {code:'LKR',name:"Sri Lankan Rupee",symbol:"Rs"},
    {code:'LRD',name:"Liberian Dollar",symbol:"$"},
    {code:'LSL',name:"Lesotho Loti",symbol:"LSL"},
    {code:'LYD',name:"Libyan Dinar",symbol:"LYD"},
    {code:'MAD',name:"Moroccan Dirham",symbol:"MAD"},
    {code:'MDL',name:"Moldovan Leu",symbol:"MDL"},
    {code:'MGA',name:"Malagasy Ariary",symbol:"Ar"},
    {code:'MKD',name:"Macedonian Denar",symbol:"MKD"},
    {code:'MMK',name:"Myanmar Kyat",symbol:"K"},
    {code:'MNT',name:"Mongolian Tugrik",symbol:"₮"},
    {code:'MOP',name:"Macanese Pataca",symbol:"MOP"},
    {code:'MRU',name:"Mauritanian Ouguiya",symbol:"MRU"},
    {code:'MUR',name:"Mauritian Rupee",symbol:"Rs"},
    {code:'MVR',name:"Maldivian Rufiyaa",symbol:"MVR"},
    {code:'MWK',name:"Malawian Kwacha",symbol:"MWK"},
    {code:'MXN',name:"Mexican Peso",symbol:"$"},
    {code:'MXV',name:"Mexican Investment Unit",symbol:"MXV"},
    {code:'MYR',name:"Malaysian Ringgit",symbol:"RM"},
    {code:'MZN',name:"Mozambican Metical",symbol:"MZN"},
    {code:'NAD',name:"Namibian Dollar",symbol:"$"},
    {code:'NGN',name:"Nigerian Naira",symbol:"₦"},
    {code:'NIO',name:"Nicaraguan Córdoba",symbol:"C$"},
    {code:'NOK',name:"Norwegian Krone",symbol:"kr"},
    {code:'NPR',name:"Nepalese Rupee",symbol:"Rs"},
    {code:'NZD',name:"New Zealand Dollar",symbol:"$"},
    {code:'OMR',name:"Omani Rial",symbol:"OMR"},
    {code:'PAB',name:"Panamanian Balboa",symbol:"PAB"},
    {code:'PEN',name:"Peruvian Sol",symbol:"PEN"},
    {code:'PGK',name:"Papua New Guinean Kina",symbol:"PGK"},
    {code:'PHP',name:"Philippine Peso",symbol:"₱"},
    {code:'PKR',name:"Pakistani Rupee",symbol:"Rs"},
    {code:'PLN',name:"Polish Zloty",symbol:"zł"},
    {code:'PYG',name:"Paraguayan Guarani",symbol:"₲"},
    {code:'QAR',name:"Qatari Riyal",symbol:"QAR"},
    {code:'RON',name:"Romanian Leu",symbol:"lei"},
    {code:'RSD',name:"Serbian Dinar",symbol:"RSD"},
    {code:'RUB',name:"Russian Ruble",symbol:"₽"},
    {code:'RWF',name:"Rwandan Franc",symbol:"RF"},
    {code:'SAR',name:"Saudi Riyal",symbol:"SAR"},
    {code:'SBD',name:"Solomon Islands Dollar",symbol:"$"},
    {code:'SCR',name:"Seychellois Rupee",symbol:"SCR"},
    {code:'SDG',name:"Sudanese Pound",symbol:"SDG"},
    {code:'SEK',name:"Swedish Krona",symbol:"kr"},
    {code:'SGD',name:"Singapore Dollar",symbol:"$"},
    {code:'SHP',name:"St. Helena Pound",symbol:"£"},
    {code:'SLE',name:"Sierra Leonean Leone",symbol:"SLE"},
    {code:'SLL',name:"Sierra Leonean Leone (1964—2022)",symbol:"SLL"},
    {code:'SOS',name:"Somali Shilling",symbol:"SOS"},
    {code:'SRD',name:"Surinamese Dollar",symbol:"$"},
    {code:'SSP',name:"South Sudanese Pound",symbol:"£"},
    {code:'STN',name:"São Tomé & Príncipe Dobra",symbol:"Db"},
    {code:'SVC',name:"Salvadoran Colón",symbol:"SVC"},
    {code:'SYP',name:"Syrian Pound",symbol:"£"},
    {code:'SZL',name:"Swazi Lilangeni",symbol:"SZL"},
    {code:'THB',name:"Thai Baht",symbol:"฿"},
    {code:'TJS',name:"Tajikistani Somoni",symbol:"TJS"},
    {code:'TMT',name:"Turkmenistani Manat",symbol:"TMT"},
    {code:'TND',name:"Tunisian Dinar",symbol:"TND"},
    {code:'TOP',name:"Tongan Paʻanga",symbol:"T$"},
    {code:'TRY',name:"Turkish Lira",symbol:"₺"},
    {code:'TTD',name:"Trinidad & Tobago Dollar",symbol:"$"},
    {code:'TVD',name:"Tuvaluan Dollar",symbol:"TVD"},
    {code:'TWD',name:"New Taiwan Dollar",symbol:"$"},
    {code:'TZS',name:"Tanzanian Shilling",symbol:"TZS"},
    {code:'UAH',name:"Ukrainian Hryvnia",symbol:"₴"},
    {code:'UGX',name:"Ugandan Shilling",symbol:"UGX"},
    {code:'USD',name:"US Dollar",symbol:"$"},
    {code:'USN',name:"US Dollar (next day)",symbol:"USN"},
    {code:'UYI',name:"Uruguayan Peso (indexed units)",symbol:"UYI"},
    {code:'UYU',name:"Uruguayan Peso",symbol:"$"},
    {code:'UZS',name:"Uzbekistani Som",symbol:"UZS"},
    {code:'VES',name:"Venezuelan Bolívar",symbol:"VES"},
    {code:'VND',name:"Vietnamese Dong",symbol:"₫"},
    {code:'VUV',name:"Vanuatu Vatu",symbol:"VUV"},
    {code:'WST',name:"Samoan Tala",symbol:"WST"},
    {code:'XAF',name:"Central African CFA Franc",symbol:"FCFA"},
    {code:'XAG',name:"Silver (troy ounce)",symbol:"XAG"},
    {code:'XAU',name:"Gold (troy ounce)",symbol:"XAU"},
    {code:'XBA',name:"European Composite Unit",symbol:"XBA"},
    {code:'XBB',name:"European Monetary Unit",symbol:"XBB"},
    {code:'XBC',name:"European Unit of Account 9",symbol:"XBC"},
    {code:'XBD',name:"European Unit of Account 17",symbol:"XBD"},
    {code:'XCD',name:"East Caribbean Dollar",symbol:"$"},
    {code:'XCG',name:"Caribbean guilder",symbol:"Cg."},
    {code:'XDR',name:"Special Drawing Rights",symbol:"XDR"},
    {code:'XEU',name:"European Currency Unit",symbol:"XEU"},
    {code:'XFU',name:"UIC Franc",symbol:"XFU"},
    {code:'XOF',name:"West African CFA Franc",symbol:"F CFA"},
    {code:'XPD',name:"Palladium (troy ounce)",symbol:"XPD"},
    {code:'XPF',name:"CFP Franc",symbol:"CFPF"},
    {code:'XPT',name:"Platinum (troy ounce)",symbol:"XPT"},
    {code:'XSU',name:"Sucre",symbol:"XSU"},
    {code:'XTS',name:"Testing Currency Code",symbol:"XTS"},
    {code:'XXX',name:"No Currency",symbol:"¤"},
    {code:'YER',name:"Yemeni Rial",symbol:"YER"},
    {code:'ZAR',name:"South African Rand",symbol:"R"},
    {code:'ZMW',name:"Zambian Kwacha",symbol:"ZK"},
    {code:'ZWG',name:"Zimbabwean Gold",symbol:"ZWG"},
    {code:'ZWL',name:"Zimbabwean Dollar (2009–2024)",symbol:"ZWL"}
  ];
  const CURRENCY_BY_CODE = {};
  ISO_CURRENCIES.forEach(c => { CURRENCY_BY_CODE[c.code] = c; });
  // Picker order: Nigeria + majors first, then the rest A-Z.
  const MAJOR_CURRENCIES = ['NGN','USD','EUR','GBP','GHS','KES','ZAR','CAD','AUD','JPY','CNY','INR','AED','CHF','XOF','XAF'];
  // Expandable crypto list (Isaac: more coins added over time — one line each).
  // USDT + USDC are required stablecoins, pinned near the top.
  const CRYPTO_LIST = [{symbol:'BTC',name:'Bitcoin'}, {symbol:'ETH',name:'Ethereum'}, {symbol:'USDT',name:'Tether USD'}, {symbol:'USDC',name:'USD Coin'}, {symbol:'BNB',name:'BNB'}, {symbol:'SOL',name:'Solana'}, {symbol:'XRP',name:'XRP'}, {symbol:'ADA',name:'Cardano'}, {symbol:'DOGE',name:'Dogecoin'}, {symbol:'TRX',name:'TRON'}, {symbol:'TON',name:'Toncoin'}, {symbol:'LINK',name:'Chainlink'}, {symbol:'AVAX',name:'Avalanche'}, {symbol:'SHIB',name:'Shiba Inu'}, {symbol:'DOT',name:'Polkadot'}, {symbol:'LTC',name:'Litecoin'}, {symbol:'BCH',name:'Bitcoin Cash'}, {symbol:'NEAR',name:'NEAR Protocol'}, {symbol:'UNI',name:'Uniswap'}, {symbol:'ICP',name:'Internet Computer'}, {symbol:'ETC',name:'Ethereum Classic'}, {symbol:'XLM',name:'Stellar'}, {symbol:'HBAR',name:'Hedera'}, {symbol:'FIL',name:'Filecoin'}, {symbol:'ARB',name:'Arbitrum'}, {symbol:'OP',name:'Optimism'}, {symbol:'INJ',name:'Injective'}, {symbol:'ATOM',name:'Cosmos'}, {symbol:'VET',name:'VeChain'}, {symbol:'ALGO',name:'Algorand'}, {symbol:'FTM',name:'Fantom'}, {symbol:'SAND',name:'The Sandbox'}, {symbol:'MANA',name:'Decentraland'}, {symbol:'AXS',name:'Axie Infinity'}, {symbol:'THETA',name:'Theta Network'}, {symbol:'XTZ',name:'Tezos'}, {symbol:'EOS',name:'EOS'}, {symbol:'AAVE',name:'Aave'}, {symbol:'SUI',name:'Sui'}, {symbol:'APT',name:'Aptos'}, {symbol:'PEPE',name:'Pepe'}];
  const CRYPTO_BY_SYMBOL = {};
  CRYPTO_LIST.forEach(c => { CRYPTO_BY_SYMBOL[c.symbol] = c; });
  // Bundled indicative snapshot (majors only) for first-run offline use.
  // Clearly labelled with its date in the UI; replaced by live/cached rates.
  const CURRENCY_SNAPSHOT_DATE = '24 December 2026';
  const SNAPSHOT_RATES_USD = { USD:1, NGN:1398.91711, EUR:0.936496, GBP:0.784152, GHS:12.045815, KES:130.175028,
    ZAR:17.792883, CAD:1.436984, AUD:1.538821, JPY:161.81486, CNY:6.711443, INR:92.913407, AED:3.6725 };
  function orderedCurrencies() {
    const majors = MAJOR_CURRENCIES.map(c => CURRENCY_BY_CODE[c]).filter(Boolean);
    const rest = ISO_CURRENCIES.filter(c => !MAJOR_CURRENCIES.includes(c.code));
    return majors.concat(rest);
  }
  function currencyUnits() {
    const units = {};
    orderedCurrencies().forEach(c => { units[c.code] = { label: c.name, symbol: c.symbol, code: c.code }; });
    return units;
  }
  function cryptoUnits() {
    const units = {};
    CRYPTO_LIST.forEach(c => { units[c.symbol] = { label: c.name, symbol: c.symbol, code: c.symbol }; });
    units.USD = { label: 'US dollar', symbol: '$', code: 'USD' };
    units.NGN = { label: 'Nigerian naira', symbol: '₦', code: 'NGN' };
    return units;
  }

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
    currency: { label: 'Currency', icon: '💱', base: 'USD', units: currencyUnits() },
    crypto: { label: 'Crypto', icon: '🪙', base: 'USD', units: cryptoUnits() },
  };

  function getCategory(id) {
    const c = Object.prototype.hasOwnProperty.call(CATEGORIES, id) ? CATEGORIES[id] : null; /* '__proto__' is not a category */
    if (!c) throw new Error('Unknown category: ' + id);
    return c;
  }
  function tempToC(v, from) { return from === 'c' ? v : from === 'f' ? (v - 32) * 5 / 9 : v - 273.15; }
  function cToTemp(c, to) { return to === 'c' ? c : to === 'f' ? c * 9 / 5 + 32 : c + 273.15; }

  function convert(categoryId, value, fromId, toId, customRates) {
    const cat = getCategory(categoryId);
    const from = Object.prototype.hasOwnProperty.call(cat.units, fromId) ? cat.units[fromId] : null;
    const to = Object.prototype.hasOwnProperty.call(cat.units, toId) ? cat.units[toId] : null;
    if (!from) throw new Error('Unknown unit: ' + fromId);
    if (!to) throw new Error('Unknown unit: ' + toId);
    const v = Number(value);
    if (!Number.isFinite(v)) throw new Error('Value must be a finite number');
    if (categoryId === 'temperature') return cToTemp(tempToC(v, fromId), toId);
    if (categoryId === 'currency') return convertFiat(v, fromId, toId, customRates);
    if (categoryId === 'crypto') {
      const ctx = customRates || {};
      return convertCrypto(v, fromId, toId, ctx.prices, ctx.fiatRates);
    }
    return v * from.factor / to.factor;
  }

  function convertAll(categoryId, value, fromId, customRates) {
    const cat = getCategory(categoryId);
    return Object.keys(cat.units).map(id => {
      let result = null;
      try { result = convert(categoryId, value, fromId, id, customRates); } catch (e) { result = null; }
      return { id, label: cat.units[id].label, symbol: cat.units[id].symbol, value: result,
               unavailable: result === null };
    });
  }


  /* ---------- Live-rates parsing + maths (v1.2) ---------- */
  function positiveRate(x) { const n = Number(x); return Number.isFinite(n) && n > 0 ? n : null; }

  // ExchangeRate-API open access: {result:'success', rates:{CODE: per-USD}, time_last_update_utc}
  function parseErApi(json) {
    if (!json || json.result !== 'success' || !json.rates || typeof json.rates !== 'object')
      throw new Error('ExchangeRate-API response not usable');
    const rates = { USD: 1 };
    Object.entries(json.rates).forEach(([code, r]) => {
      const v = positiveRate(r); if (v && CURRENCY_BY_CODE[code]) rates[code] = v;
    });
    if (Object.keys(rates).length < 50) throw new Error('ExchangeRate-API returned too few rates');
    return { rates, updatedUtc: json.time_last_update_utc || null, source: 'ExchangeRate-API' };
  }
  // Frankfurter v2: [{date, base:'USD', quote, rate}, ...] — central-bank fill.
  function parseFrankfurter(json) {
    if (!Array.isArray(json)) throw new Error('Frankfurter response not usable');
    const rates = { USD: 1 }, dates = {};
    json.forEach(row => {
      if (!row || row.base !== 'USD' || !CURRENCY_BY_CODE[row.quote]) return;
      const v = positiveRate(row.rate); if (!v) return;
      rates[row.quote] = v; dates[row.quote] = row.date || null;
    });
    if (Object.keys(rates).length < 20) throw new Error('Frankfurter returned too few rates');
    return { rates, dates, source: 'Frankfurter (central banks)' };
  }
  // Merge: ExchangeRate-API wins, Frankfurter fills gaps; keep per-code source.
  function mergeFiatRates(er, frank) {
    const rates = { USD: 1 }, sources = { USD: 'base' }, dates = {};
    // Only known currency codes with positive finite rates may merge: a
    // corrupt '__proto__' key would set the table's prototype, and a
    // negative/NaN rate must never override a good one.
    const take = (src, source, srcDates) => Object.entries((src && src.rates) || {}).forEach(([c, r]) => {
      const v = positiveRate(r);
      if (!v || !Object.prototype.hasOwnProperty.call(CURRENCY_BY_CODE, c)) return;
      rates[c] = v; sources[c] = source; if (srcDates && srcDates[c]) dates[c] = srcDates[c];
    });
    if (frank) take(frank, frank.source, frank.dates);
    if (er) take(er, er.source, null);
    return { rates, sources, dates };
  }
  function fiatCoverage(rates) {
    const unavailable = ISO_CURRENCIES.filter(c => !(rates && rates[c.code] > 0)).map(c => c.code);
    return { covered: ISO_CURRENCIES.length - unavailable.length,
             total: ISO_CURRENCIES.length, unavailable };
  }
  // rates are per-USD. Missing/invalid rate = unavailable, never estimated.
  function convertFiat(amount, fromCode, toCode, rates) {
    const v = Number(amount);
    if (!Number.isFinite(v)) throw new Error('Value must be a finite number');
    const table = Object.assign({}, SNAPSHOT_RATES_USD, rates || {});
    if (fromCode === toCode) {
      if (!CURRENCY_BY_CODE[fromCode]) throw new Error('Unknown currency: ' + fromCode);
      return v;
    }
    const rf = positiveRate(table[fromCode]), rt = positiveRate(table[toCode]);
    if (!rf || !rt) throw new Error('Rate unavailable from source: ' + (!rf ? fromCode : toCode));
    return v / rf * rt;
  }
  // Binance batch ticker: [{symbol:'BTCUSDT', price:'...'}, ...] -> USD prices.
  // USDT is priced at 1 USD (it is the quote asset); USDC via USDCUSDT.
  function parseBinance(json) {
    if (!Array.isArray(json)) throw new Error('Binance response not usable');
    const prices = { USDT: 1 };
    json.forEach(row => {
      if (!row || typeof row.symbol !== 'string' || !row.symbol.endsWith('USDT')) return;
      const sym = row.symbol.slice(0, -4);
      if (!CRYPTO_BY_SYMBOL[sym]) return;
      const v = positiveRate(row.price); if (v) prices[sym] = v;
    });
    return prices;
  }
  function cryptoUsdValue(code, prices, fiatRates) {
    if (code === 'USD') return 1;
    if (code === 'NGN') {
      const ngn = positiveRate((fiatRates || SNAPSHOT_RATES_USD).NGN);
      return ngn ? 1 / ngn : null;
    }
    return prices ? positiveRate(prices[code]) : null;
  }
  function convertCrypto(amount, fromCode, toCode, prices, fiatRates) {
    const v = Number(amount);
    if (!Number.isFinite(v)) throw new Error('Value must be a finite number');
    if (fromCode === toCode) return v;
    const uf = cryptoUsdValue(fromCode, prices, fiatRates);
    const ut = cryptoUsdValue(toCode, prices, fiatRates);
    if (!uf || !ut) throw new Error('Price unavailable from source: ' + (!uf ? fromCode : toCode));
    return v * uf / ut;
  }
  function median(nums) {
    const a = (nums || []).filter(n => Number.isFinite(n) && n > 0).sort((x, y) => x - y);
    if (!a.length) return null;
    const m = Math.floor(a.length / 2);
    return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
  }
  // Parallel-market indicator from P2P USDT/NGN ad prices (buy side + sell
  // side): median each side after trimming >2% outliers, then mid of medians.
  // An indicator only — never a guaranteed street/dealer quote.
  function parallelIndicator(buyPrices, sellPrices) {
    const side = prices => {
      const med = median(prices); if (!med) return null;
      return median((prices || []).filter(p => Math.abs(p - med) / med <= 0.02));
    };
    const buy = side(buyPrices), sell = side(sellPrices);
    if (!buy && !sell) return null;
    if (!buy || !sell) return buy || sell;
    return (buy + sell) / 2;
  }
  function rateGap(official, parallel) {
    if (!(official > 0) || !(parallel > 0)) return null;
    return { ngn: parallel - official, pct: (parallel - official) / official * 100 };
  }
  // Fold accents so plain typing finds accented names: "colon" -> Colón,
  // "sao tome" -> São Tomé, "cordoba" -> Córdoba, "krona" -> Króna.
  function foldSearch(s) {
    return String(s || '').slice(0, 100).trim().toLowerCase() /* cap search input length */
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }
  function searchCurrencies(query) {
    const q = foldSearch(query);
    const all = orderedCurrencies();
    if (!q) return all;
    return all.filter(c => foldSearch(c.code).includes(q) || foldSearch(c.name).includes(q));
  }
  function searchCrypto(query) {
    const q = foldSearch(query);
    const extras = [{ symbol: 'USD', name: 'US dollar' }, { symbol: 'NGN', name: 'Nigerian naira' }];
    const all = CRYPTO_LIST.concat(extras);
    if (!q) return all;
    return all.filter(c => foldSearch(c.symbol).includes(q) || foldSearch(c.name).includes(q));
  }

  function formatNumber(v) {
    if (!Number.isFinite(v)) return '—';
    if (v === 0) return '0';
    const a = Math.abs(v);
    if (a >= 999999999999.5 || a < 1e-6) return v.toExponential(6).replace(/\.?0+e/, 'e'); /* 999,999,999,999.9 must not round up to a 13-digit plain number */
    const s = v.toLocaleString('en-US', { maximumFractionDigits: a >= 100 ? 4 : 8 });
    return s;
  }

  return { CATEGORIES, CURRENCY_SNAPSHOT_DATE, SNAPSHOT_RATES_USD, ISO_CURRENCIES,
    CURRENCY_BY_CODE, MAJOR_CURRENCIES, CRYPTO_LIST, CRYPTO_BY_SYMBOL, orderedCurrencies,
    parseErApi, parseFrankfurter, mergeFiatRates, fiatCoverage, convertFiat,
    parseBinance, convertCrypto, median, parallelIndicator, rateGap,
    searchCurrencies, searchCrypto, convert, convertAll, formatNumber };
});
