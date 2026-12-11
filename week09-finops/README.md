# FinOps Architecture Lab

An interactive, dependency-free calculator for a modeled web API with 50,000 monthly active users and 15 million monthly requests. Baseline: four always-running Fargate tasks at 4 vCPU/16 GB, low assumed average CPU, two availability zones, Multi-AZ PostgreSQL db.m5.large with 500 GiB gp3, 5,000 GB S3 Standard, two NAT gateways, an ALB and networking. This profile intentionally uses Fargate rather than the example's EC2 instances.

```mermaid
flowchart LR
  Client --> ALB
  ALB --> AZA[AZ A: two tasks]
  ALB --> AZB[AZ B: two tasks]
  AZA --> DB[RDS PostgreSQL Multi-AZ]
  AZB --> DB
  AZA --> NATA[NAT A]
  AZB --> NATB[NAT B]
  NATA --> S3[S3 objects]
  NATB --> S3
  AZA -. optimized S3 gateway endpoint .-> S3
  AZB -. optimized S3 gateway endpoint .-> S3
```

Default baseline **$1,592.22/month**. All four changes **$1,105.00/month**, saving **$487.22 (30.60%)**. Unit cost per 10,000 requests falls from $1.06 to $0.74. Modeled targets: 99.9% monthly API availability and p95 under 500 ms at normal load; neither target is proven by this calculator.

| Independent change | Monthly savings | Baseline % | Trade-off / safeguard |
|---|---:|---:|---|
| Right-size all tasks to 2 vCPU/8 GB | $340.24 | 21.37% | Keep 4 replicas; test memory, p95 and peak CPU |
| S3 gateway endpoint, 80% eligible NAT bytes | $108.00 | 6.78% | Retain NAT for other destinations; endpoint policy review |
| AZ-local app calls, 80% avoidable transfer reduction | $8.00 | 0.50% | Preserve cross-AZ failover; no change to RDS replication |
| 60% cold S3 objects to Standard-IA | $30.98 | 1.95% | Retrieval/transition costs included; retention assumptions apply |

## Run

Install Node.js 22 or later. No npm install is needed. Double-click START.cmd, or run `node server.mjs` and open http://localhost:8099. Run `node --test test.mjs` for independent calculation and boundary checks. The same files can be served by any static host. No credentials, paid AWS resources, or real user data are needed.

See [pricing audit](PRICING-AUDIT.md), [AI prompt log](AI-PROMPT-LOG.md), [QA](QA.md), and [recording guide](RECORDING.txt). Only the four toggle changes affect optimized versus baseline; changes to workload inputs apply to both. Reset clears all toggles and restores workload defaults.

## Public demo
https://ching202.github.io/ad371-recording-labs/week09-finops/

START.cmd opens the hosted demo. START-LOCAL.cmd starts the optional local server; Node.js is already installed on this computer.
