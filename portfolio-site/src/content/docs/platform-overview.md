---
title: "Platform Overview"
description: "Orientation to the AETHEL Cloud platform: scope, guiding principles, organisational structure, and how the documentation is organised."
slug: "platform-overview"
category: "Overview"
tags: ["overview", "platform", "aethel-cloud"]
order: 1
draft: false
updated: 2026-06-20
---

## Purpose

AETHEL Cloud is a fictional enterprise platform simulation used to demonstrate Platform
Engineering, Infrastructure Engineering, DevOps, Cloud Architecture and SRE practices at
scale. This documentation describes how the platform is designed, operated, and evolved.

The platform is a running simulation: 50 microservices deployed across three public clouds
(GCP, AWS, OCI), six Kubernetes clusters, continuous GitOps delivery, full observability,
and a deliberate chaos engineering programme.

## Guiding Principles

- **GitOps first** — every change reaches production through a reviewed, versioned Git change; the cluster is always converged to the desired state in Git.
- **Automation over heroics** — recovery, scaling, and remediation are automated; runbooks are for validation and escalation, not routine manual work.
- **Observability by default** — every service emits metrics, logs, and traces; SLOs are defined before new services are accepted into the platform.
- **Least privilege everywhere** — identities, network policies, and secrets are granted the minimum scope required and revoked when no longer needed.
- **Boring technology** — prefer managed services and well-understood primitives over novelty; evaluate change through RFCs and record decisions as ADRs.

## Organisation

| Team | Responsibility |
|:---|:---|
| Platform Engineering | Clusters, GitOps, CI/CD, developer platform |
| Infrastructure Engineering | Networking, cloud accounts, capacity, cost |
| SRE | SLOs, incident response, reliability engineering |
| Security Engineering | Identity, policy, secrets, compliance |
| Data Platform | Databases, Kafka, storage, backup/recovery |
| Service Teams | Own the full lifecycle of their microservices |

## How This Documentation Is Organised

| Section | Content |
|:---|:---|
| Architecture | System design, topology, and component relationships |
| Infrastructure | Cloud providers, networking, capacity |
| Kubernetes | Cluster architecture and platform add-ons |
| CI/CD | Pipelines, GitOps, and release automation |
| Security | Threat model, identity, policy |
| Observability | Metrics, logs, traces, alerting |
| Reliability | SLOs, incident response, resilience |

Related documents: [System Architecture](/engineering/docs/system-architecture/),
[GitOps & Continuous Delivery](/engineering/docs/gitops-continuous-delivery/),
[Reliability & SLOs](/engineering/docs/reliability-slos/).
