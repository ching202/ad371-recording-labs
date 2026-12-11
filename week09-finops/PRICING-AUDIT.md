# Pricing audit and formulas

Snapshot fetched December 10, 2026. Region us-east-1, USD, Linux/x86 Fargate. 730 hours/month. Official AWS price-list evidence (SKU, effective date, units) is saved under evidence. This is a fixed-capacity planning estimate, not a vendor quote or a tested capacity guarantee.

| Component | Rate | Quantity / formula |
|---|---:|---|
| Fargate vCPU | $0.04048/hour | 4 tasks × 4 vCPU × 730 |
| Fargate RAM | $0.004445/GB-hour | 4 tasks × 16 GB × 730 |
| RDS PostgreSQL db.m5.large Multi-AZ | $0.356/hour | 730; SKU already includes Multi-AZ |
| RDS gp3 Multi-AZ | $0.23/GB-month | 500 GiB allocated |
| NAT gateway | $0.045/hour + $0.045/GB | two AZs × 730 hours + 3,000 GB |
| Internet data out | $0.09/GB | max(0, 2,000 − 100); first paid tier |
| App cross-AZ transfer | $0.01/GB per side | 500 GB × 2 billable sides; app traffic only |
| S3 Standard | $0.023/GB-month | 5,000 GB, within first 50 TB |
| S3 Standard-IA | $0.0125/GB-month | optimized cold fraction 60% |
| Standard PUT / GET | $0.005 / $0.0004 per 1,000 | 500,000 PUT + 2,000,000 GET |
| IA GET | $0.001 per 1,000 | 10% of GETs with lifecycle enabled |
| IA retrieval / transition | $0.01/GB; $0.01/1,000 transitions | 1% cold bytes/month; 10,000 transitions |
| ALB | $0.0225/hour + $0.008/LCU-hour | one ALB and average one LCU |
| Public IPv4 | $0.005/address-hour | four addresses × 730 |

## Corrections and audit findings

1. The provided starter's 500 GiB PostgreSQL gp3 / 2,000 IOPS combination is invalid. At this size, gp3 includes 12,000 IOPS and 500 MiB/s baseline. This model adds no extra provisioned IOPS. This is a correction to the supplied starter, not a fabricated AI hallucination.
2. Query the exact Multi-AZ RDS SKU. The current rate is $0.356; do not guess a Single-AZ price and double it, then accidentally double the result again.
3. The first generated test fixture incorrectly expected $680.9072 compute. Independently multiplying 4 × 730 × (4 × .04048 + 16 × .004445) gives $680.4768. The expected value was repaired; the model already used the correct formula. Seven tests now pass. This was a real AI-authored arithmetic error in verification data.
4. NAT hourly, NAT processed bytes, public IPv4 and internet egress are separate lines. A free S3 gateway endpoint removes the eligible NAT byte path, not the gateway's fixed charge or all internet egress.
5. Avoid fake savings from removing Multi-AZ or deploying a primary DB on Spot. Four API replicas and RDS redundancy remain. Memory headroom still needs load testing before a real right-size change.
6. Lifecycle savings include extra IA request, retrieval and transition costs. Assume objects exceed 128 KiB, remain in IA at least 30 days, and are eligible for transition. Early deletion, tiny objects, or frequent retrievals invalidate the estimate. No first-month backfill transition storm is modeled.

## Mathematical scope

Totals sum unrounded line items. Savings = baseline − optimized. Percent = savings / baseline × 100. Cost per 10,000 = optimized / requests × 10,000. Zero users/requests yield N/A unit metrics. Negative, nonfinite and excessive inputs normalize to supported bounds. Storage capped at 50,000 GB and egress at 10,000 GB to remain in the selected tiers.

Request count scales the assumed S3 request mix and transition count, not fixed compute automatically. Network GB inputs vary independently. The model does not forecast CPU demand. No percentage discounts are stacked. Database backups within included allocation are assumed; excess backups, logs, support, WAF, domain, taxes and paid cache are excluded and should be added before a procurement decision. 100 GB egress allowance is assumed available to this workload; shared-account consumption may reduce it.

## Official sources

- https://aws.amazon.com/fargate/pricing/
- https://aws.amazon.com/rds/postgresql/pricing/
- https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/CHAP_Storage.html
- https://aws.amazon.com/vpc/pricing/
- https://aws.amazon.com/ec2/pricing/on-demand/ (data transfer)
- https://aws.amazon.com/s3/pricing/
- https://aws.amazon.com/elasticloadbalancing/pricing/
- https://docs.aws.amazon.com/vpc/latest/privatelink/gateway-endpoints.html
- https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AmazonECS/current/us-east-1/index.json
- https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AmazonRDS/current/us-east-1/index.json
- https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AmazonS3/current/us-east-1/index.json
- https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AWSELB/current/us-east-1/index.json
