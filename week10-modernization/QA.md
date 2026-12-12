# Verification — December 11, 2026

- `node --test test.mjs`: integrated contract, cutover, rollback, failure and recovery check passed. Transcript: `evidence/integration-tests.txt`.
- Users/orders return 200 from legacy; inventory returns 200 from modern. Both inventory backends have compatible item data. Invalid SKU returns 400; unknown route 404; invalid control 400.
- Test actually stops the legacy Docker container. Users and orders return bounded JSON 502 responses; ten successive modern inventory requests return 200. Legacy is restored in a finally block, then verified healthy.
- Browser Test all routes renders all three 200 responses with backend labels, timings and JSON. Normal browser console had no recorded errors. Narrow mobile layout stacks the controls and keeps labels readable.
- Evidence: `evidence/dashboard.png`. Failure isolation means successful independent requests here; this small local test does not prove production latency or zero downtime.
- No live CDC, authentication, write migration or multi-AZ gateway was implemented. These are explicitly planned in MIGRATION-PLAN.md.

## Recording-day regression and correction

The browser sequence exposed a shared gateway DNS lookup failure: requesting both stopped legacy routes could also time out the otherwise healthy modern route. The gateway now uses asynchronous IPv4 DNS resolution for the internal Docker HTTP requests, retaining the 1.2-second timeout. The integration test now requests both failed legacy routes before checking ten successful inventory requests. It passed again during the recorded demonstration (1 test passed, 0 failed). Chrome Network showed users/orders 502 and inventory 200, then all three 200 after restarting legacy. The normal console was clear and the 390-pixel responsive view rendered and returned inventory 200. This local IPv4 setup is not a general-purpose production proxy.
