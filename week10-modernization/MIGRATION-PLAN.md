# Migration plan and AI audit

## Context
An illustrative retail monolith owns users, orders and inventory in a shared store. A catalog fix risks checkout. Extract the read-only inventory domain first while checkout stays stable. This is a simulated teaching system, not Kyle's production platform.

## Phases and exit criteria
1. Assess: map API callers, session ownership, database constraints, compliance and peak loads. Capture current payloads and success/latency metrics. Retire unused routes only after owner approval.
2. Introduce a highly available ingress proxy in production. Initially route everything to legacy. Check contract compatibility, timeouts and request IDs. Demo uses one local gateway, which is a single point of failure.
3. Extract inventory reads: full-load a separately owned inventory store, then apply ordered CDC events from the legacy system of record. Use source event IDs for deduplication, delete/tombstone handling and replay checkpoints. Verify row counts/checksums, authorization and replication lag before canary reads.
4. Cut over: shadow reads without side effects; compare outputs; route 1%, then 10%, then 100% only while error rate, p95 and data reconciliation gates pass. For this demo the route switch is immediate and both fixtures have the same contract. It demonstrates a no-restart routing change, not a measured production zero-downtime guarantee.
5. Transfer writes in a separate release: choose one writer, pause or fence old writes briefly if needed, drain changes, reconcile, then switch ownership. Avoid independent dual writes. An outbox/CDC pipeline can deliver events at least once; consumers must be idempotent. Write rollback requires reverse replication/reconciliation or a planned write pause, not simply flipping a route.
6. Retire: verify no callers remain, archive required data, rehearse restore, remove sync jobs and old infrastructure. Assign an owner and completion date for each domain. Deliver customer-visible improvements alongside each slice.

## Tool evaluation
| Tool | Appropriate use | Limits / selection |
|---|---|---|
| AWS DMS | Full load and ongoing changes between supported databases | Assess engine/DDL support, task cost, lag and validation. Does not extract business logic. Proposed for a future relational data migration, not running here. |
| Docker Compose | Reproducible isolated local service processes and networks | Used here. Does not migrate schemas/data or provide production multi-AZ orchestration. |
| AWS Transform MGN (formerly Application Migration Service) | Server rehost using block replication | Optional deadline-driven move of the old host. Does not decompose domains. Current documentation uses the Transform MGN name. |
| Versioned SQL migrations (Flyway/Liquibase) | Expand/contract schema changes under version control | Separate from CDC and application refactoring. Backward compatibility and recovery need tests. |

## Audit of generated implementation
- Correct: one ingress, separate processes, independent modern snapshot, explicit route allowlist, fixed internal upstreams, 1.2-second timeout, clean JSON 502 and stable inventory schema.
- Missing data migration: the first scaffold included two JSON files but no ongoing synchronization. This plan corrects the documentation gap. It does NOT relabel the fixture as live CDC. The implemented prototype remains read-only; production writes and replication are deferred explicitly.
- Fault isolation: no fallback from modern inventory to legacy on failure. Silent fallback could serve stale or incompatible data. Manual read-only rollback is explicit. Stop legacy and prove modern remains healthy.
- Shared session trap: demo is unauthenticated and has no sessions. Production needs gateway identity validation, consistent claims/tenant authorization and a token/session migration plan. No client-side CORS workaround.
- Control plane: route switch is a local teaching endpoint bound to loopback via Docker, with same-origin/JSON checks. Do not expose publicly without authentication, authorization and audited configuration changes. Route choice resets to modern if gateway restarts.
- The two data files ship in one image for convenience but each process reads only its own file. Production needs separate data credentials/stores, secret management, monitoring and redundant gateways.

Sources verified December 10, 2026:
https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/strangler-fig.html
https://docs.aws.amazon.com/dms/latest/userguide/Welcome.html
https://docs.aws.amazon.com/mgn/latest/ug/what-is-mgn.html
https://docs.docker.com/compose/
