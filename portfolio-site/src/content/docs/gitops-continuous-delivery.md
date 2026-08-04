---
title: "GitOps & Continuous Delivery"
description: "How AETHEL Cloud ships changes: CI pipelines, GitOps convergence, progressive delivery, and release gates."
slug: "gitops-continuous-delivery"
category: "CI/CD"
tags: ["gitops", "argocd", "ci-cd", "release", "delivery"]
order: 1
draft: false
updated: 2026-06-25
---

## Delivery Model

Every change to the platform flows through Git. Service teams merge to `main`; CI builds
and validates an image; ArgoCD detects the new desired state and converges the clusters.
There is no direct access to production from CI credentials — the cluster only trusts the
Git repository.

## CI Pipeline

```mermaid
flowchart LR
    DEV["Developer push"] --> CI["CI (Gitea Actions)"]
    CI --> BUILD["Build image"]
    BUILD --> TEST["Unit + contract tests"]
    TEST --> SCAN["Trivy + dependency scan"]
    SCAN --> PUSH["Push to registry"]
    PUSH --> RENDER["Render manifests (Kustomize)"]
    RENDER --> PR["Open PR to GitOps repo"]
    PR --> REVIEW["Review + merge"]
    REVIEW --> ARGO["ArgoCD sync"]
    ARGO --> CLUSTERS["GKE / EKS / OKE"]
```

- Secrets are never rendered into manifests; services reference `ExternalSecret` entries backed by Vault.
- Images are immutable and referenced by digest in the GitOps repository.
- SAST and dependency scanning gate the merge; container scanning gates the sync.

## GitOps with ArgoCD

- **App-of-Apps**: a single application set defines every workload; per-service overlays live beside the service repository.
- **Progressive delivery**: Argo Rollouts performs canary analysis with Prometheus metrics; failed analysis auto-rolls-back.
- **Synchronisation window**: automatic syncs are paused during maintenance windows; manual sync requires review.
- **Drift detection**: any out-of-band change is reverted on the next sync and reported as an incident.

## Release Cadence

- The platform ships roughly 40 deployments per day across all services.
- Deployments are measured with DORA metrics (deployment frequency, lead time, change
  failure rate, MTTR) and reviewed on the [Platform Dashboard](/engineering/dashboard/).
- Emergency hotfixes bypass the canary stage only with an approved exception and are
  documented in the incident report.

Related documents: [System Architecture](/engineering/docs/system-architecture/),
[Security Model](/engineering/docs/security-model/).
