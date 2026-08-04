---
title: "Cilium 1.18 & Gateway API GA"
description: "Platform release upgrading Cilium to 1.18, promoting Gateway API to GA, and adding progressive delivery to the developer platform."
version: "2.14.0"
date: 2026-07-10
author: "AETHEL Cloud"
tags: ["cilium", "gateway-api", "platform", "release"]
type: minor
draft: false
---

## Highlights

- **Cilium 1.18** across all six clusters, with Cluster Mesh and WireGuard unchanged.
- **Gateway API promoted to GA**: all internal and external HTTPRoute policies now use the
  stable `v1` API group; legacy `Ingress` objects are migrated automatically.
- **Progressive delivery for service teams**: Argo Rollouts canary analysis is now
  self-service from the developer platform.

## Upgrades

| Component | From | To |
|:---|:---|:---|
| Cilium | 1.16 | 1.18 |
| Gateway API CRDs | v1beta1 | v1 (GA) |
| Argo CD | 2.11 | 2.12 |
| External Secrets Operator | 0.10 | 0.12 |

## Migration Notes

- Gateway API migration is rolling and validated per cluster; `Ingress` objects continue to
  work during the transition.
- No downtime is expected; network policy behaviour is unchanged.
- Rollback: `argocd app rollback` to the previous revision (documented in the rollback
  runbook).

## Validation

- All SLOs met during the rollout; deployment frequency returned to ~40/day within 24 hours.
- Chaos pass rate: 94% over the post-release week.
