# OCHAGWU Unit Converter v1.2 — Live Rates Update Plan

Prepared Wed 23 Dec 2026 ~01:30 WAT from Isaac's instruction (23 Dec 01:28 WAT):
live internet rates, Nigeria black market + official bank rates side-by-side,
major crypto conversion (more added over time), ALL world currencies included.
Deploy: **Thu 24 Dec 2026 14:00 WAT** (one-off cron
`unit-converter-live-rates-deploy-dec24`, owner goal:daily-github-app-builds).
Current: v1.1 Christmas live on Microsoft Store (9NQMV59XZJN7), offline
indicative USD/NGN snapshot only, no Android permissions. Christmas theme
stays (auto-off 28 Dec) — do not remove it in this update.

## Verified free sources (live-checked 23 Dec 2026 ~01:29 WAT, no key, no card)

### 1. Official/market fiat — PRIMARY: ExchangeRate-API open access
- `GET https://open.er-api.com/v6/latest/USD` — LIVE-VERIFIED 200.
  Returned `result:"success"`, `time_last_update_utc` Wed 23 Dec 2026
  00:02:31 UTC, `time_next_update_utc` Thu 24 Dec 00:05 UTC, NGN 1398.16.
- **166 currency codes** in the USD response (counted from live payload),
  incl. NGN, GHS, KES, ZAR, XOF/XAF, pegged/exotic codes (CLF, FOK, KID,
  TVD, HRK, SLL+ SLE, ZWG+ZWL, CNH+CNY).
- No key/signup, HTTPS, **CORS `*`** (browser fetch OK — works in the
  Windows web shell and Android WebView).
- Updates **once per day**; docs: cache, hourly requests safe, daily never
  triggers limits. Attribution required: show "Rates: ExchangeRate-API"
  with link in-app. Caching allowed; do not redistribute raw feed.
- Honest label: these are daily market/reference rates, NOT tick-by-tick
  and NOT a specific bank's board rate. UI must say "Official/market rate
  (daily)" with the update timestamp — never call it "live bank rate".

### 2. Official fiat — SECONDARY/fill: Frankfurter v2 (central banks)
- `GET https://api.frankfurter.dev/v2/rates?base=USD` — LIVE-VERIFIED 200.
  Open-source (MIT), no key, CORS open, free incl. commercial use.
  Aggregates official rates from ~105 central banks/official sources.
  NGN returned: 1400.27 dated 2026-12-22 (vs er-api 1398.16 — close,
  different fixing; that is normal, show source + date).
- Coverage: ~165–228 quotes depending on count method; live payload
  includes fiat NOT in er-api (KPW, SVC, CMD) plus metals (XAU/XAG/XPT/
  XPD) and ~35 crypto daily rates (BTC, ETH, SOL, XRP, ADA, DOGE-class).
  Per-quote `date` varies (weekends/holidays) — always display the date.
- Frankfurter v1 is ECB-only (~30 currencies) — do NOT use v1.
- Use v2 to (a) fill fiat codes er-api lacks, (b) cross-check NGN,
  (c) metals bonus if trivial. Merge rule: er-api wins where both exist;
  Frankfurter fills gaps; every rate keeps its own source+date label.

### "All currencies in the entire world" — how to honour it honestly
- Bundle the full ISO 4217 active currency list (code + name + symbol,
  ~180 entries) in the app, searchable by code/name/country.
- Union of er-api (166) + Frankfurter v2 fills reaches effectively all
  actively-quoted ISO codes. Any bundled code with no rate from either
  source shows **"Rate unavailable from source"** — never invent/estimate
  a rate. Report the exact covered count in the deploy report (e.g.
  "172 of 180 ISO codes have rates; 8 unavailable: …").
- Conversion math: store USD-based table, cross-convert any pair locally.

### 3. Nigeria black market (parallel) — NO reliable free licensed API exists
Verified findings 23 Dec 2026:
- **AbokiForex API is PAID**: ₦70,000/month (100 req/day), key required.
  Do NOT subscribe/pay without Isaac's explicit approval.
- abokiFX public site/news quotes street buy/sell (e.g. Mon 22 Dec 2026:
  parallel ₦1,520 buy / ₦1,530 sell vs CBN NFEM ~₦1,399). No licensed
  free API; scraping their pages is not licensed — do NOT scrape.
- Binance P2P has **no NGN ads** (NGN delisted Feb–Mar 2024) — unusable.
- Bybit P2P USDT/NGN is active (22 Dec ~₦1,475–1,483 median buy) via the
  keyless web-UI endpoint `api2.bybit.com/fiat/otc/item/online` (POST,
  undocumented, best-effort, CORS unproven from app shell). P2P USDT
  median typically runs ~2–3% ABOVE cash aboki street rate. It is a
  parallel-market *indicator*, not the cash black-market rate itself.
- CBN official: no simple free no-key CBN JSON API verified (oanor
  gateway returned 401 on live check despite "10 free calls" claim;
  allratestoday needs a free key). Official side therefore = er-api/
  Frankfurter NGN labelled "Official/market (CBN-window reference)".

**Design (honest, never fake):** Nigeria card showing side-by-side:
  - Official/market USD→NGN (er-api, timestamped) and GBP/EUR→NGN.
  - "Black market (parallel) indicator": attempt Bybit P2P USDT/NGN
    median (fraud-filtered: reputable merchants, trim outliers >2% from
    median, mid of buy/sell medians) IF it works from both Android and
    Windows shells at build time; label exactly: "Parallel-market
    indicator from P2P USDT ads — street cash rates vary by city/dealer
    and are usually a little lower. Confirm before transacting."
  - If Bybit fetch fails/blocked in either shell: show last cached
    indicator with its timestamp, else "Parallel rate unavailable right
    now" + keep the existing manual "your own ₦-per-$ rate" override.
  - NEVER hardcode a stale street number as if live. NEVER present the
    P2P indicator as an official or guaranteed dealer quote.
  - Also show the gap (₦ and %) between parallel indicator and official.

### 4. Major crypto — PRIMARY: Binance public market data
- `GET https://data-api.binance.vision/api/v3/ticker/price?symbols=[...]`
  — LIVE-VERIFIED 200 no key (BTC 47633.83, ETH 1534.98, SOL 59.97 at
  check time). Market-data-only host, CORS-enabled public endpoints,
  weight-based per-IP limits (one batched symbols call = tiny weight).
  Geo note: api.binance.com is geo-blocked in some countries;
  data-api.binance.vision is the recommended public-data host — use it.
  If a user's region blocks it, offline/cache fallback applies.
- CoinGecko keyless: IP-shared limits, Demo key needs account — use only
  as optional fallback, never require a key. Binance primary is enough.
- **USDT and USDC are REQUIRED** (Isaac 23 Dec 01:29 WAT: "add usdt and
  usdc to the update tommorow") — stablecoins pinned near the top of the
  crypto list, with NGN conversion shown prominently (official rate, and
  USDT also against the parallel-market indicator, since USDT/NGN is how
  many Nigerians actually price dollars). Never drop them in symbol
  verification; if a pair is missing, price via USD directly.
- **Launch list (~40 majors, expandable):** BTC, ETH, USDT, USDC, BNB,
  SOL, XRP, ADA, DOGE, TRX, TON, LINK, AVAX, SHIB, DOT, LTC, BCH, NEAR,
  UNI, ICP, ETC, XLM, HBAR, FIL, ARB, OP, INJ, ATOM, VET, ALGO, FTM,
  SAND, MANA, AXS, THETA, XTZ, EOS, AAVE, SUI, APT, PEPE.
  (Verify each symbol exists as `<SYM>USDT` at build; drop/replace any
  delisted, report final count. USDT/USDC priced vs USD directly.)
- Expandable design (Isaac: "as time goes on you add more crypto"): one
  `CRYPTO_LIST` array {symbol, name} in a single config spot; adding a
  coin = one line. Note this in README so biweekly updates grow the list.
- Crypto converts to/from USD and NGN (via official rate; optionally
  parallel indicator for USDT/NGN context) and crypto-to-crypto via USD.

## Features to build (v1.2, Android + Windows parity, same cycle)
1. Currency category rebuilt: searchable picker with ALL ISO 4217
   currencies (code, name, symbol), favourites/recent kept, swap, copy.
2. Live fetch on open + Refresh button; show source + "updated <time>"
   per rate group; auto-refresh at most hourly for fiat (daily source),
   crypto refresh on open/refresh (and optional 60s while screen open —
   respect weight limits, stop when hidden).
3. Nigeria card: official vs black-market indicator side-by-side + gap,
   manual override retained.
4. New Crypto category: majors list above, searchable, live USD prices,
   convert amount ↔ USD/NGN/other crypto. USDT + USDC pinned near top
   with prominent NGN conversion (Isaac 23 Dec 01:29 WAT).
5. Offline fallback: last cached rates (localStorage) clearly labelled
   "Offline — rates from <timestamp>"; first-run/no-cache falls back to
   bundled snapshot clearly labelled indicative with its date. App must
   remain fully usable offline for units; never block on network.
6. Android: add INTERNET + ACCESS_NETWORK_STATE permissions only;
   cleartext stays off (HTTPS only). Windows shell: plain fetch (CORS OK
   for er-api/Frankfurter/Binance-vision; Bybit best-effort — if CORS
   blocks it on Windows, use the Windows native fetch route already used
   by OCHAGWU Bible desktop build, or degrade to cached/unavailable
   label — test and report which).
7. Privacy policy + store listing updated: app now makes network requests
   to the named rate providers; no accounts/ads/tracking; no personal
   data sent (only currency codes requested); cache stays on-device.
   Update Data-safety answers accordingly (no data collected/shared).
8. Attribution lines in-app: ExchangeRate-API (required), Frankfurter,
   Binance market data, Bybit P2P indicator disclaimer.
9. Keep: all 11 unit categories, history, dark mode, Christmas theme
   (to 27 Dec), accessibility labels, large touch targets.

## Version + What's new (plain language, verify saved before submit)
- Android v1.2 (versionCode 3), Windows/MSIX 1.2.0.0.
- What's new draft: "New in version 1.2: live exchange rates for every
  world currency, searchable by name or code. Nigeria official and
  black market (parallel) rates side by side. New Crypto converter with
  Bitcoin, Ethereum, USDT, USDC and 40 major coins at live prices,
  including naira conversion. Works offline
  with your last saved rates. Christmas theme continues to 27 December."
  (Adjust coin count to final verified list before submitting.)

## Tests (hard — Isaac 22 Dec: detect bugs before he does)
- Existing suite passes (node tests/test_converter.js) + new tests:
  ISO list count/coverage count, cross-conversion math (USD→NGN→USD
  round-trip), pair conversion via USD base, crypto conversion math,
  gap % math, cache fallback labelling, unavailable-rate handling,
  malformed/empty API response handling, same-currency = identity.
- Live-fetch smoke test each source from the built app context
  (Android WebView + Windows shell): er-api, Frankfurter v2, Binance
  batch (all launch symbols return prices), Bybit indicator or honest
  unavailable state. Screenshot currency + Nigeria card + crypto.
- Offline test: airplane-mode/no-network launch → cached/snapshot labels,
  units still convert, no spinner-forever, no crash.
- Refresh test: manual refresh updates timestamp; rapid taps don't spam
  (debounce); background/foreground doesn't duplicate timers.
- Search test: "naira", "NGN", "yen", "bitcoin", "BTC" all find results;
  empty search state clean. Large/small amounts formatting (1e9, 0.0001).
- APK installs, version 1.2 shown; EXE runs; MSIX block-map valid
  (MakeAppx-equivalent builder — never plain-zip MSIX).

## Deploy steps (Thu 24 Dec 2026 14:00 WAT run)
1. Build v1.2 per this plan; run all tests above; fix before sending.
2. Send Isaac APK + EXE + GitHub repo link in ONE report, text + voice.
   BLOCKER: repo `github.com/OCHAGWU-001/ochagwu-unit-converter` still
   404 pending Isaac creating the empty public repo (GitHub App cannot
   create repos). If it exists by then: push + send link. If not: send
   APK/EXE, state repo still pending his creation, do not fake a link.
3. MSIX 1.2.0.0 with valid block map; Partner Center: submit update
   ONLY if no submission is in certification for Unit Converter then;
   paste What's new, verify it saved on read-back, keep category/pricing/
   listing (update description for live rates + privacy URL content).
   Report submission ID/status exactly; never claim live before evidence.
4. Update README (features, sources, attribution, expandable crypto
   list), PRIVACY.md, STORE-LISTING.md, STORE-UPDATE-v1.2.md.
5. Log result in daily memory + store-feedback.json if applicable.
6. No paid APIs/keys/cards/signups without Isaac's approval. If a source
   dies or demands a key at build time: fall back per design, report it,
   never pay or fake rates.
