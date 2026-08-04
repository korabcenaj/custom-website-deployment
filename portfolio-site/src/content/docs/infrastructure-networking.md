---
title: "Infrastructure & Networking"
description: "Cloud accounts, VPC design, connectivity, and capacity planning for the AETHEL Cloud multi-cloud footprint."
slug: "infrastructure-networking"
category: "Infrastructure"
tags: ["infrastructure", "networking", "gcp", "aws", "oci", "terraform"]
order: 1
draft: false
updated: 2026-06-18
---

## Cloud Footprint

AETHEL Cloud runs in three public clouds with non-overlapping CIDR ranges so that
connectivity between clusters can be direct and unambiguous:

| Cloud | Region | Cluster | Cluster CIDR |
|:---|:---|:---|:---|
| GCP | europe-west1 | GKE (primary) | 10.100.0.0/16 |
| AWS | eu-west-1 | EKS (secondary) | 10.200.0.0/16 |
| OCI | eu-frankfurt-1 | OKE (tertiary) | 10.30.0.0/16 |

All infrastructure is managed with Terraform; state is stored in a remote backend with
state locking and plan review enforced in CI.

## Network Topology

```mermaid
flowchart LR
    subgraph GCP["GCP europe-west1"]
        GKE["GKE Cluster"]
    end
    subgraph AWS["AWS eu-west-1"]
        EKS["EKS Cluster"]
    end
    subgraph OCI["OCI eu-frankfurt-1"]
        OKE["OKE Cluster"]
    end

    GKE <-->|"Cilium Cluster Mesh (WireGuard)"| EKS
    GKE <-->|"Cilium Cluster Mesh (WireGuard)"| OKE
    EKS <-->|"Cilium Cluster Mesh (WireGuard)"| OKE
```

- Inter-region links use cloud-native transit (GCP Interconnect, AWS Transit Gateway, OCI FastConnect).
- All cluster-mesh traffic is encrypted at the kernel level with WireGuard.
- Non-overlapping CIDRs allow GlobalService to route across clusters without NAT.

## Connectivity and DNS

- Public DNS is managed at Cloudflare with DNSSEC and near-zero TTLs for failover.
- Internal service discovery uses Kubernetes DNS plus a shared mesh DNS for cross-cluster
  services exposed through GlobalService.
- Egress is controlled with network policy; private egress uses NAT and allowlisted
  destinations.

## Capacity and Lifecycle

- Nodes are sized for headroom; KEDA and the HPA autoscale workloads on real-time metrics.
- Node pools use spot/preemptible capacity for stateless workers, with on-demand capacity
  for stateful workloads.
- Cluster upgrades are automated (GKE autopilot-style; EKS/OKE via planned maintenance
  windows) and validated with the [k8s-maintenance-orchestrator](/projects/k8s-maintenance-orchestrator/) tooling.

Related documents: [Kubernetes Platform](/engineering/docs/kubernetes-platform/),
[System Architecture](/engineering/docs/system-architecture/).
