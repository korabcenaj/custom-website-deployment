---
title: "Multi-Cloud Regional Failover: A Measured 42-Second RTO"
description: "Benchmark of automated regional failover across GCP, AWS, and OCI in the AETHEL Cloud simulation: methodology, measured timings, and the engineering behind a 42-second recovery time objective."
date: 2026-05-12
author: "Korab Cenaj"
tags: ["failover", "multi-cloud", "rto", "dr", "benchmark", "cilium"]
type: benchmark
draft: false
---

## Abstract

Regional failover is the most consequential resilience exercise a multi-cloud platform can
run. This paper documents a repeatable benchmark used in the AETHEL Cloud simulation to
measure failover from the primary region (GCP) to a secondary region (AWS), with a stated
recovery time objective (RTO) of 42 seconds and a recovery point objective (RPO) of zero.

## Methodology

The benchmark runs against the simulation topology (non-production copy) and measures the
interval from *failure declaration* to *serving traffic in the secondary region*:

1. Simulate primary-region loss by isolating the GCP cluster from the mesh.
2. Verify health-check failover at the edge and in the mesh.
3. Measure time-to-serve: first successful end-to-end request through the secondary region.
4. Validate data integrity: RPO measured as the lag between the last acknowledged write in
   the primary and the first read in the secondary.

Each run repeats 10 times; results below are the median and p95.

## Results

| Run | Time-to-serve (s) | Data loss (RPO) | Notes |
|:---|:---|:---|:---|
| Median | 41.8 | 0s | Synchronous replication |
| p95 | 46.1 | 0s | DNS + mesh convergence |
| Worst | 52.4 | 0s | Full cache warm |

## What Makes 42 Seconds Possible

```mermaid
sequenceDiagram
    participant E as Edge (Cloudflare)
    participant H as Health Checks
    participant A as AWS Cluster
    participant DB as Postgres (Standby)

    Note over E,H: Region loss detected
    H->>H: 3 consecutive failures (5s)
    H->>E: Mark primary unhealthy
    E->>A: Route traffic to secondary
    A->>A: Scale up (KEDA)
    A->>DB: Promote standby
    DB-->>A: Ready (replay WAL)
    A-->>E: Health check OK
    Note over E,A: Traffic serving in secondary
```

The key enablers:

- **RPO 0s** — synchronous streaming replication with a multi-cloud standby; no replay window.
- **Fast health checks** — edge health checks with a 5-second failure threshold and near-zero TTL DNS.
- **Mesh convergence** — Cilium Cluster Mesh re-routes within seconds once the primary is unreachable.
- **Warm capacity** — KEDA keeps a minimum secondary footprint, so scale-up is additive rather than from zero.

## Limitations

This is a simulation benchmark; it does not include real WAN packet loss, cloud-provider
incidents, or human decision time. Real production failover would add coordination time and
could be slower. The benchmark's purpose is to validate the automation and find the
weakest link in the recovery path — not to promise a production RTO.
