# OCHAGWU Unit Converter

By **Isaac Ochagwu Ijachi** 🇳🇬

Fast, fully offline unit + currency converter. No account needed. Free version supported by ads; Premium removes ads and unlocks extras, no permissions on Android.

## Features
- 11 categories: length, mass, temperature, area, volume, speed, time,
  data, energy, pressure and currency.
- Instant conversion, one-tap swap, "in every unit" table, copy result.
- Recent-conversion history and dark mode, stored only on your device.
- Currency uses a clearly labelled indicative offline snapshot
  (21 December 2026), never presented as live; you can save your own
  ₦-per-$ rate on-device.

## Run / test
Open `index.html` in any browser, or:
```bash
node tests/test_converter.js   # 21 tests
```

## Android / Play Store readiness
- Package `com.isaac.ochagwuunitconverter`, v1.1 (versionCode 2).
- targetSdk 36 (Android 16, current Play floor for new submissions),
  minSdk 24, adaptive icon (foreground/background/monochrome), no permissions,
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
SI/imperial definitions. No third-party libraries or assets.

## Version 1.1 — Christmas seasonal theme

A festive Christmas theme (seasonal banner with countdown, holiday colours
and gentle falling snow) appears automatically from **1 to 27 December** and
switches itself off on **28 December** — same shared `seasonal.js` on
Android and Windows, respecting reduced-motion settings. Core behaviour is
unchanged. Version notes: "New in version 1.1: a festive Christmas theme with a seasonal banner, holiday colours and gentle falling snow from 1 to 27 December. It switches off automatically on 28 December. Everything else works exactly as before."
