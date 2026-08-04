# Terraform ownership map

## Purpose and scope

This map assigns change ownership across Terraform, Kubernetes manifests, CI,
manual/external operations, and legacy resources. It describes repository and
operator responsibility. Aggregate live resource types were checked on
24 July 2026, but this is not a full policy export, billing audit, or drift
report.

- **Source:** `sources/terraform-ownership.mmd`
- **Generated output:** `generated/terraform-ownership.svg`

![Sanitized Terraform ownership map](generated/terraform-ownership.svg)

## Components and ownership boundaries

Terraform owns declared Firebase/custom-domain configuration, Cloud Storage and
lifecycle, IAM/WIF, monitoring, budget controls, and artifact policies.
Kubernetes manifests own namespaces, ServiceAccounts/RBAC, NetworkPolicies, and
CronJobs. CI owns static validation and deployment. DNS-provider records,
notification destinations, billing/account administration, restore approval,
and key custody remain manual or external. Removed compute belongs to the
historical boundary, not the active architecture.

## Change flow and failure paths

A cloud change should flow configuration → validate/plan → reviewed apply →
service-specific verification. A cluster change follows render/review → apply or
reconciliation → rollout/status checks. Manual handoffs are explicit gates.
State mismatch, provider/API failure, denied credentials, out-of-band drift,
incomplete DNS, unconfigured notifications, or an unreviewed restore stops the
flow at its owning boundary.

## Omissions and verification

State contents, account/project/provider IDs, credentials, full IAM policy,
billing ownership, and external-system values are omitted. Terraform
configuration, state, and cleanup records dated 15 July 2026 were reviewed.
On 24 July, Firebase routes and aggregate GCP inventory confirmed the active
hosting, storage, WIF, monitoring, snapshot, and artifact resources, with no
VM/GKE/Cloud Run/Cloud SQL runtime. Residual snapshots, the registry, and the
default network still require a separate plan and ownership review before any
cleanup.

Review changes against the [hybrid-cloud architecture](hybrid-cloud.md) and
the repository's Terraform validation commands.

Regenerate and validate with `npm run diagrams && npm run diagrams:check`.
