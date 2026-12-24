# OCHAGWU Unit Converter — Store update v1.3 (24 December 2026)

- Android v1.3 (versionCode 4), Windows/MSIX 1.3.0.0. NOT submitted yet.
- What's new: "Bug fix: Refresh rates now always fetches fresh rates from
  ExchangeRate-API and Frankfurter, shows the source date and the current
  1 USD = naira rate, and clearly labels saved or offline rates with their
  age. Your saved custom rate now warns when it overrides the live rate."

Notes: fetch uses cache:'no-store' (no cache-buster query — Frankfurter
rejects unknown parameters with HTTP 422). Bundled offline snapshot updated
to 24 December 2026 (1 USD = ₦1,398.92).
