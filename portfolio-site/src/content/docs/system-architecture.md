---
title: "System Architecture"
description: "The AETHEL Cloud system architecture: edge, service mesh, data layer, and the principles that keep 50 microservices coherent across three clouds."
slug: "system-architecture"
category: "Architecture"
tags: ["architecture", "microservices", "multi-cloud", "platform"]
order: 1
draft: false
updated: 2026-06-22
---

## Architectural Style

AETHEL Cloud is a domain-oriented microservice architecture running on Kubernetes. Services
are organised around bounded contexts, communicate over the network using internal APIs and
asynchronous events, and own their data stores. A dedicated platform team provides the
shared infrastructure and developer platform; service teams own everything above it.

## Logical Architecture

```mermaid
flowchart TB
    subgraph Edge["Edge Layer"]
        CF["Cloudflare CDN / WAF"]
        LB["Global Load Balancer"]
    end

    subgraph Mesh["Service Mesh"]
        APIGW["API Gateway"]
        AUTH["Auth Service"]
        SVC1["Domain Services"]
        SVC2["Async Workers"]
    end

    subgraph Data["Data Layer"]
        PG[("PostgreSQL (CloudNativePG)")]
        KAFKA["Kafka (Strimzi)"]
        REDIS[("Redis")]
        OBJ["Object Storage"]
    end

    subgraph Platform["Platform Services"]
        OBS["Observability (OTel + Prometheus)"]
        GITOPS["ArgoCD"]
        VAULT["Vault"]
    end

    CF --> LB --> APIGW
    APIGW --> AUTH
    APIGW --> SVC1
    SVC1 --> PG
    SVC1 --> KAFKA
    SVC2 --> KAFKA
    SVC2 --> OBJ
    AUTH --> REDIS
    SVC1 -.-> OBS
    GITOPS -.-> SVC1
    VAULT -.-> SVC1
```

## Edge and Routing

- Cloudflare provides DNS, CDN, and WAF at the edge.
- A global load balancer routes to the primary region; regional failover is automated with a 42-second RTO target.
- East-west traffic between clusters is encrypted with WireGuard through Cilium Cluster Mesh; north-south traffic terminates at the edge.

## Service Mesh and Internal Communication

- Kubernetes Gateway API is used for ingress and east-west traffic policies.
- Services communicate with HTTP/2 internal APIs and Kafka events for asynchronous flows.
- Every service exposes a health endpoint, Prometheus metrics, and OTel traces.

## Data Layer

| Store | Use | High Availability |
|:---|:---|:---|
| PostgreSQL (CloudNativePG) | Relational data, per-service schemas | Streaming replication, RPO 0s |
| Kafka (Strimzi) | Event bus, stream processing | 3 brokers, MirrorMaker2 to DR |
| Redis | Cache, sessions, rate limits | Sentinel cluster |
| Object Storage | Blobs, backups, analytics exports | Cross-cloud replication |

## Cross-Cutting Concerns

- **Security**: zero-trust network policy, mTLS within the mesh, Vault for secrets, Kyverno for policy.
- **Observability**: OpenTelemetry → Prometheus, Loki, Tempo; SLOs defined per service.
- **Resilience**: retries, timeouts, circuit breakers, chaos experiments scheduled in the simulation.

Related documents: [Infrastructure & Networking](/engineering/docs/infrastructure-networking/),
[Kubernetes Platform](/engineering/docs/kubernetes-platform/).
