# OCHAGWU Unit Converter

By **Isaac Ochagwu Ijachi** 🇳🇬

Fast unit, world-currency and crypto converter. No account needed. Free
version supported by ads; Premium removes ads and unlocks extras
(200-entry history, favourite conversions, CSV export). A separate paid
OCHAGWU Unit Converter Premium app is also listed on Microsoft Store.

## Features
- 12 categories: length, mass, temperature, area, volume, speed, time,
  data, energy, pressure, currency and crypto.
- **Currency (v1.2):** searchable picker with 189 bundled world currencies
  (ISO 4217 + quoted offshore/pegged/metal codes). Live daily
  official/market rates when online (172 of 189 covered at the 24 Dec 2026
  check; codes with no source rate show "Rate unavailable from source" —
  never an invented rate). Sources: ExchangeRate-API (primary, attribution
  in-app), Frankfurter central-bank rates (fill). Works offline with your
  last saved rates, clearly labelled with their timestamp; first-run
  offline falls back to a labelled indicative snapshot (21 Dec 2026).
- **Nigeria card (v1.2):** official/market USD, GBP and EUR → NGN beside a
  black-market (parallel) indicator from P2P USDT ads (Bybit), with the
  ₦/% gap. The indicator is not a guaranteed street/dealer quote — street
  cash rates vary by city/dealer and are usually a little lower. Your own
  saved ₦-per-$ rate override is retained.
- **Crypto (v1.2):** 41 major coins at live Binance market prices,
  converting to/from USD, NGN and other coins. USDT and USDC are pinned
  near the top with prominent naira conversion (USDT also against the
  parallel indicator). Adding a coin later = one line in `CRYPTO_LIST`
  in `converter-core.js`.
- Instant conversion, one-tap swap, "in every unit" table, copy result,
  search by name/code/symbol, Refresh button (debounced).
- Recent-conversion history and dark mode, stored only on your device.
  Christmas theme 1–27 December, auto-off 28 December.

## Run / test
Open `index.html` in any browser, or:
```bash
node tests/test_converter.js   # 23 tests
node tests/test_rates.js       # 48 checks: rates parsing/maths/search/gap
node tests/test_premium.js     # 37 checks
node tests/test_seasonal.js    # 18 tests
node tests/live_smoke.js       # live sources (network, no keys)
```

## Android / Play Store readiness
- Package `com.isaac.ochagwuunitconverter`, v1.5 (versionCode 6).
- targetSdk 36 (Android 16, current Play floor for new submissions),
  minSdk 24, adaptive icon (foreground/background/monochrome),
  INTERNET + ACCESS_NETWORK_STATE permissions only (for live rates),
  cleartext traffic off.
- `android/build-apk.sh` builds a test APK and, with `BUNDLETOOL_JAR` set, the
  .aab Play requires. Default signing is the local DEBUG keystore (direct
  install only, NOT Play-uploadable); set `CONVERTER_KEYSTORE`,
  `CONVERTER_KS_PASS`, `CONVERTER_KEY_ALIAS`, `CONVERTER_KEY_PASS` to sign a
  release build with Isaac's upload keystore, which is never committed.
- Privacy policy: `PRIVACY.md`. Store listing drafts + Data safety / content
  rating answers: `STORE-LISTING.md`. Assets in `store/`.

## Licence
Original code and artwork by Isaac Ochagwu Ijachi. Unit factors are standard
SI/imperial definitions. Exchange rates: ExchangeRate-API, Frankfurter,
Binance market data, Bybit P2P indicator (see in-app attribution).
No third-party libraries or assets.

## Version 1.5 — Ads auto-load on open (28 December 2026)

Free-version banner (AdsJumbo App ID `1nlg368vxu2a`, MG Ads fallback units)
now requests automatically when the app opens, including first launch — the
old "Allow ads" click gate, first-launch block and 4-second delay are removed,
and the slot sits visibly under the header. Premium and an active Pro Pass
load no ads. Supersedes the prepared-but-unsubmitted v1.4 package; submit
v1.5 (MSIX 1.5.0.0 / APK versionCode 6) instead. See `STORE-UPDATE-v1.5.md`.

What's new: "Bug fixes. Free-version ads now load automatically when the app opens; Premium removes ads and unlocks 200-entry history, favourites and CSV export. Live exchange and crypto rates with offline saved rates."

## Version 1.2 — Live rates, Nigeria card, Crypto (24 December 2026)

What's new: "New in version 1.2: live exchange rates for world currencies, searchable by name or code. Nigeria official and black market (parallel) rates side by side. New Crypto converter with Bitcoin, Ethereum, USDT, USDC and 41 major coins at live prices, including naira conversion. Works offline with your last saved rates. Christmas theme continues to 27 December."

## Version 1.1 — Christmas seasonal theme

A festive Christmas theme (seasonal banner with countdown, holiday colours
and gentle falling snow) appears automatically from **1 to 27 December** and
switches itself off on **28 December** — same shared `seasonal.js` on
Android and Windows, respecting reduced-motion settings.
