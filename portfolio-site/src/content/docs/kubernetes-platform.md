---
title: "Kubernetes Platform"
description: "Cluster architecture, node pools, platform add-ons, and workload placement on the AETHEL Cloud Kubernetes fleet."
slug: "kubernetes-platform"
category: "Kubernetes"
tags: ["kubernetes", "cilium", "karpenter", "gke", "eks", "oke"]
order: 1
draft: false
updated: 2026-06-15
---

## Cluster Fleet

Six Kubernetes clusters across three clouds serve the platform:

- **Three regional clusters** (GKE primary, EKS secondary, OKE tertiary) run the
  production microservice fleet with Cilium Cluster Mesh between them.
- **Edge clusters** (k3s) run lightweight workloads close to consumers.
- **DR cluster** hosts backup validation and recovery rehearsal workloads.

All clusters are converged by ArgoCD from a single Git repository (App-of-Apps pattern).

## Node Architecture

| Pool | Workload | Capacity | Autoscaling |
|:---|:---|:---|:---|
| System | CNI, DNS, ingress, operators | Small, on-demand | HPA |
| General | Stateless services | Spot + on-demand mix | KEDA + HPA |
| Data | Stateful (Postgres, Kafka, Redis) | On-demand, zone-spread | Manual with validation |
| GPU | AI inference workloads | Spot + on-demand | KEDA |

## Platform Add-Ons

- **CNI**: Cilium with Cluster Mesh, WireGuard encryption, and network policy.
- **Ingress**: Gateway API with a shared edge gateway and per-service HTTPRoute policies.
- **Policy**: Kyverno for validation and mutation; OPA for admission decisions.
- **Secrets**: External Secrets Operator syncing from Vault; no raw secrets in Git.
- **Observability**: Prometheus Operator, OTel collectors, Grafana, Loki, Tempo.
- **Chaos**: LitmusChaos for scheduled experiments in the simulation.

## Workload Placement

```mermaid
flowchart TB
    subgraph Control["Control Plane"]
        API["API Server"]
        SCHED["Scheduler"]
    end
    subgraph Nodes["Worker Nodes"]
        N1["Node: system"]
        N2["Node: general"]
        N3["Node: data"]
        N4["Node: GPU"]
    end
    API --> SCHED
    SCHED --> N1
    SCHED --> N2
    SCHED --> N3
    SCHED --> N4
```

Placement rules use node affinity, topology spread constraints, and priority classes:

- Stateful workloads are spread across availability zones with anti-affinity.
- Stateless workloads tolerate spot nodes and are scaled by KEDA on queue depth and metrics.
- System workloads are pinned to the system pool with high priority.

## Upgrades and Maintenance

Upgrades follow the documented maintenance workflow: drain in waves, validate
health checks, and roll back on failure. The [capacity placement optimizer](/projects/k8s-capacity-placement-optimizer/)
and [maintenance orchestrator](/projects/k8s-maintenance-orchestrator/) automate and validate
these procedures.

Related documents: [Infrastructure & Networking](/engineering/docs/infrastructure-networking/),
[GitOps & Continuous Delivery](/engineering/docs/gitops-continuous-delivery/).
