---
title: "Security Model"
description: "Identity, zero-trust networking, secrets, policy, and compliance controls across the AETHEL Cloud platform."
slug: "security-model"
category: "Security"
tags: ["security", "zero-trust", "vault", "policy", "iam"]
order: 1
draft: false
updated: 2026-06-21
---

## Threat Model Summary

The security model assumes a compromised workload and a compromised network segment are
possible at any time. Controls are designed so that a single compromise does not grant
lateral movement or access to sensitive data.

## Identity and Access

- **Human access**: SSO through Keycloak with MFA; short-lived cloud credentials via workload identity federation; no standing keys.
- **Workload identity**: Kubernetes Service Accounts mapped to cloud IAM through OIDC; workloads assume the least privilege needed.
- **Cluster access**: RBAC with namespaced roles; audit log review is part of the security review process.

## Zero-Trust Networking

```mermaid
flowchart TB
    subgraph Policy["Network Policy (Cilium)"]
        DENY["Default deny all"]
        ALLOW["Allow specific service pairs"]
        TLS["mTLS within mesh"]
    end
    WORKLOAD["Workload"] -->|"Only allowed paths"| POLICY["Cilium Policy"]
    POLICY --> PEER["Named peers"]
    POLICY --> EGRESS["Allowlisted egress"]
```

- Default-deny network policy: every service must declare the peers it talks to.
- mTLS is enforced between services in the mesh.
- Egress is allowlisted; DNS-based policy restricts where workloads can connect.

## Secrets

- **Vault** is the single source of truth for secrets; dynamic credentials where possible.
- **External Secrets Operator** syncs only the secrets a namespace needs.
- Rotation is automated; leaked-secret response is documented in the runbooks.

## Policy and Compliance

- **Kyverno** enforces labels, resource limits, image provenance, and Pod Security Standards.
- **OPA** gates admission for higher-level business rules.
- Periodic compliance reviews map controls to the [Compliance](/aethel/compliance/) programme,
  including backup/restore evidence per the recovery validation framework.

Related documents: [GitOps & Continuous Delivery](/engineering/docs/gitops-continuous-delivery/),
[Kubernetes Platform](/engineering/docs/kubernetes-platform/).
