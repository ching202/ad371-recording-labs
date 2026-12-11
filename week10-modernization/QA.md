# Verification — December 10, 2026

- `node --test test.mjs`: integrated contract, cutover, rollback, failure and recovery check passed. Transcript: `evidence/integration-tests.txt`.
- Users/orders return 200 from legacy; inventory returns 200 from modern. Both inventory backends have compatible item data. Invalid SKU returns 400; unknown route 404; invalid control 400.
- Test actually stops the legacy Docker container. Users return a bounded JSON 502; ten successive modern inventory requests return 200. Legacy is restored in a finally block, then verified healthy.
- Browser Test all routes renders all three 200 responses with backend labels, timings and JSON. Normal browser console had no recorded errors. Narrow mobile layout stacks the controls and keeps labels readable.
- Evidence: `evidence/dashboard.png`. Failure isolation means successful independent requests here; this small local test does not prove production latency or zero downtime.
- No live CDC, authentication, write migration or multi-AZ gateway was implemented. These are explicitly planned in MIGRATION-PLAN.md.
