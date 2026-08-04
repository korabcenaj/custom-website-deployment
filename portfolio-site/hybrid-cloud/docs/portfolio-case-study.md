# Hybrid-Cloud k3s Backup and Static Delivery

![Hybrid-cloud architecture](../../docs/architecture/generated/hybrid-cloud.svg)

## Problem and initial architecture

The portfolio had an idle GKE environment, a static site duplicated across
Cloud Run and a Cloud Storage HTTPS load balancer, and no focused encrypted k3s
configuration backup. The continuously billed GKE nodes were removed after
confirming no user workloads or persistent volumes.

## Static hosting decision

Source inspection found only HTML, CSS, JavaScript, JSON, images, a PDF, a
manifest, and a service worker: no SSR, API routes, runtime variables,
authentication middleware, or WebSockets. Cloud Run was therefore unnecessary.
Firebase Hosting was selected for managed custom-domain TLS, CDN delivery, and
no continuously running application compute. On 24 July 2026, the production
apex returned HTTP 200 with Firebase Hosting headers, `www` redirected to it,
the catalogue and a case-study route returned HTTP 200, and an unknown route
returned the intended HTTP 404. Aggregate GCP inventory confirmed no VM, GKE,
Cloud Run, or Cloud SQL runtime, one active WIF pool/provider, zero
user-managed service-account keys, and the configured storage and monitoring
controls. Ten snapshots, one Artifact Registry repository, and the default
network remain explicit migration-residue review items rather than deletion
approval.

## Hybrid-cloud implementation

Terraform defines Firebase site/domain resources, private backup storage,
version/lifecycle rules, IAM, k3s Workload Identity Federation, the reused
private Artifact Registry repository and cleanup policy, log metrics, alerts,
uptime checks, a dashboard, and a 5 PLN budget. It creates no GKE, VM, NAT,
load balancer, or reserved address.

k3s runs a hardened CronJob that collects an allowlisted configuration
inventory, compresses and age-encrypts it, uploads it, compares the remote size,
emits structured local status, attempts a Cloud Logging write, and removes
temporary data. The manifests define a separate least-privilege registry-auth
CronJob, scheduled every 30 minutes, to use renewable federation and refresh
the private image-pull token. Its 16 July runtime state was not independently checked.
Uploaded public JWKS lets Google validate tokens without reaching the private
cluster issuer.

## Monitoring and recovery

Terraform configures Cloud Logging metrics for success, failure, and encrypted
size; alert policies cover failure, 23-hour absence, and repeated portfolio
downtime. Notification delivery depends on configured channels. The dashboard
queries uptime, successes, failures, and size. The 15 July operational record
reports a 4,973-byte age file, matching remote size, a Cloud Logging entry, and
successful decrypt-and-list inspection. It does not record extraction, dry run,
resource application, data restore, or application-consistency testing.

## Cost optimization, risks, and results

The target has no continuously running cloud application compute. Its 0-5 PLN
monthly goal is an estimate, not measured savings or a billing cap. The 15 July
archive records removal of the legacy load balancer and reserved IP and
retention of the old static bucket pending a separate retention decision. Other
tradeoffs are refreshing uploaded JWKS after k3s signing-key rotation,
safeguarding the age identity, and accepting the operational overhead of a
registry-auth job configured to run every 30 minutes.

This self-managed implementation exercises Google Cloud administration,
Kubernetes/k3s, Terraform, IAM/WIF, Storage, Firebase, Artifact Registry, Bash,
CI/CD, monitoring, backup inspection, security, and cost governance. The
allowlisted archive cannot reconstruct an application or cluster by itself;
Secrets, configuration values, storage contents, databases, RBAC, and bootstrap
dependencies require separate authoritative sources and restore tests. Because
selected workload specs retain literal fields, the encrypted inventory must
also be treated as sensitive until those values have been inspected.
