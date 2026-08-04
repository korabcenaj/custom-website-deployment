# Visualization index

All diagrams are generated from `docs/architecture/sources/` with
`npm run diagrams`. Public SVGs are a sanitized subset copied to
`assets/diagrams/`; detailed SVGs remain documentation-only.

| Diagram | Purpose | Audience | Class | Source | Generated | Embedded locations | Validation |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Engineering Landscape | Public delivery, Google Cloud, Oracle Cloud recovery, local source, automation, and observability boundaries | Recruiter, engineer | Public | `sources/engineering-landscape.mmd` | `generated/engineering-landscape.svg` | README, homepage | `npm run diagrams:check` |
| Hybrid-Cloud Platform | Deployment, backup, management, monitoring, and security planes | Recruiter, operator | Public | `sources/hybrid-cloud.mmd` | `generated/hybrid-cloud.svg` | README, hybrid-cloud docs, homepage | `npm run diagrams:check` |
| OCI Kubernetes DR | Validated encrypted backup and isolated restore with implemented, planned, and blocked controls | Recruiter, operator | Public | `sources/oci-k3s-dr.mmd` | `generated/oci-k3s-dr.svg` | OCI case study, homepage | `npm run diagrams:check` |
| Heterogeneous GPU Inference | API, job state, queues, device-specific workers, runtime models, observability, and CI boundary | Engineer | Public | `sources/dual-gpu-ai-orchestrator.mmd` | `generated/dual-gpu-ai-orchestrator.svg` | GPU orchestrator case study | `npm run diagrams:check` |
| k3s Platform | Sanitized cluster topology and logical platform services | Engineer, operator | Public | `sources/k3s-platform.mmd` | `generated/k3s-platform.svg` | k3s docs, homepage | `npm run diagrams:check` |
| Kubernetes Request Path | DNS-to-Pod request troubleshooting | Engineer, operator | Public | `sources/request-path.mmd` | `generated/request-path.svg` | networking, runbook, homepage | `npm run diagrams:check` |
| Service Path Analyzer | Analyzer stages and detectable conditions | Engineer, interviewer | Public | `sources/service-path-analyzer.mmd` | `generated/service-path-analyzer.svg` | analyzer case study | `npm run diagrams:check` |
| Backup and Restore | Backup verification, restore inspection, dry-run, and apply | Operator, reviewer | Public | `sources/backup-restore.mmd` | `generated/backup-restore.svg` | DR docs, runbooks, homepage | `npm run diagrams:check` |
| DR Dependencies | Recovery graph and analyzer risk patterns | Operator, engineer | Internal-safe | `sources/dr-dependencies.mmd` | `generated/dr-dependencies.svg` | DR docs | `npm run diagrams:check` |
| CI/CD Workflows | Static and container delivery quality gates | Recruiter, engineer | Public | `sources/ci-cd.mmd` | `generated/ci-cd.svg` | CI docs, homepage | `npm run diagrams:check` |
| Cluster Lifecycle | Controlled startup/shutdown and failure paths | Operator | Internal-safe | `sources/cluster-lifecycle.mmd` | `generated/cluster-lifecycle.svg` | lifecycle runbooks | `npm run diagrams:check` |
| Observability | Metrics, logs, probes, dashboards, alerts, and operator action | Operator, engineer | Internal-safe | `sources/observability.mmd` | `generated/observability.svg` | observability docs | `npm run diagrams:check` |
| Security and Identity | Trust boundaries and least-privilege controls | Engineer, reviewer | Internal-safe | `sources/security-controls.mmd` | `generated/security-controls.svg` | security docs | `npm run diagrams:check` |
| Storage | Primary, replica, backup, off-site, and restore target | Operator, engineer | Internal-safe | `sources/storage.mmd` | `generated/storage.svg` | storage docs | `npm run diagrams:check` |
| Terraform Ownership | Terraform, manifests, CI, manual, external, and legacy ownership | Maintainer, operator | Internal-safe | `sources/terraform-ownership.mmd` | `generated/terraform-ownership.svg` | ownership docs | `npm run diagrams:check` |
| Project Relationships | Portfolio projects mapped to capabilities | Recruiter, interviewer | Public | `sources/project-relationships.mmd` | `generated/project-relationships.svg` | README, homepage | `npm run diagrams:check` |

Every architecture page records purpose, scope, source/output, review method,
shown/omitted components, sanitization, related documentation, and validation.
