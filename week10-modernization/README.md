# Strangler Fig modernization prototype

The browser uses one gateway at http://localhost:8100. `/api/users` and `/api/orders` go to the legacy monolith. `/api/inventory` goes to an independently running modern service with its own snapshot. A live switch demonstrates rollback of compatible reads without changing the client URL.

```mermaid
flowchart LR
  Client --> Gateway[Single ingress :8100]
  Gateway -->|users and orders| Legacy[Legacy :3001]
  Gateway -->|inventory| Modern[Modern :3002]
  Legacy --> LD[Legacy store]
  Modern --> MD[Independent inventory store]
```

## Run and demonstrate
Install Docker Desktop with Linux containers. Double-click START.cmd, or run:
```powershell
docker compose up --build -d
curl.exe -i http://localhost:8100/api/users
curl.exe -i http://localhost:8100/api/inventory
docker compose stop legacy
curl.exe -i http://localhost:8100/api/users
curl.exe -i http://localhost:8100/api/inventory
docker compose start legacy
```
While legacy is stopped, users returns a bounded JSON 502; inventory still returns 200. `node --test test.mjs` performs routing, compatible read cutover/rollback, malformed SKU, unknown path, invalid control input and an actual container stop/recovery test. It restores legacy in a finally block. `docker compose down` stops this project's containers without deleting other projects.

Dockerfile uses Node 22 Alpine and a non-root runtime user. No package dependencies. Gateway is the only published port and binds to loopback. Live URL: **N/A - Local Docker Compose Strangler Topology**, explicitly allowed by the assignment.

See [migration roadmap/tool comparison and audit](MIGRATION-PLAN.md), [prompt log](AI-PROMPT-LOG.md), [QA](QA.md), and [recording guide](RECORDING.txt). No live production data, CDC, write migration or cloud deployment is claimed.
