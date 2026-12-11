# Verification — December 10, 2026

- `node --test test.mjs`: seven tests pass. Covers baseline arithmetic, all 16 toggle combinations, each savings lever, zero denominator and constrained extreme/invalid input. Transcript: `evidence/calculation-tests.txt`.
- Browser: Enable all immediately changed $1,592.22 to $1,105.00, with $487.22 / 30.6% savings. Bill-of-material rows and the bar comparison update together.
- Zero requests and zero users display N/A for unit metrics. Reset restores defaults and unchecks all levers.
- Normal browser console had no recorded errors. Screenshot: `evidence/dashboard.png`.
- No production load test was performed. Fixed compute capacity does not scale automatically with the request input. Before using the proposed smaller fleet, measure memory, p95 latency and peak load.
- Inputs are bounded to the rate tiers described in PRICING-AUDIT.md. Prices are a dated estimate, not an invoice.

- Responsive checks: 1920 x 1080 desktop and 390 x 844 mobile; no page-level horizontal overflow. Public GitHub Pages calculator was verified with all toggles enabled and no recorded errors/warnings.
