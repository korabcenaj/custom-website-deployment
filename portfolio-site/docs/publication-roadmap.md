# Publication Roadmap — Engineering Content, 12 Months

**Scope:** Aug 2026 → Jul 2027. This is a *planning* document. No articles are
written here; each entry is the production spec an article must meet before it
is published.

**Rule that governs everything below:** the portfolio already commits to
"no unverifiable claims" (see `scripts/validate-projects.mjs` and the case-study
evidence model). Every article must therefore be *evidence-first*: the
implementation work, screenshots, diagrams, code, and benchmarks are produced
**before** the prose is written, and the artifacts are committed to this
repository. A spec without committed evidence is a draft, not a publication.

---

## 1. Editorial principles

1. **No filler.** Every post must contain at least one of: a reproducible
   configuration, a measured benchmark, a decision with a rationale, or an
   incident/lesson with a root cause.
2. **Every article demonstrates real engineering work.** It must reference the
   AETHEL Cloud platform model (`src/data/architecture.ts`), a lab build
   (k3s / GCP / AWS / OCI), or a documented incident — never a hypothetical.
3. **Series are the structure.** Single posts only when they seed a series.
   Each series has an index post and cross-links between parts.
4. **Evidence artifacts live in the repo** — `docs/screenshots/`,
   `assets/diagrams/` (Mermaid sources + generated SVGs), and code under
   `hybrid-cloud/`. Screenshots are referenced, not pasted into
   the body, and must be reproducible.
5. **Publication dependencies are respected.** No part publishes before the
   lab work, benchmark, and linked content it depends on exist.
6. **Dependency inversion:** research/RFC/ADR/runbook/incident content precedes
   or accompanies the blog post that cites it — the blog explains *decisions*
   already recorded in the reference layer.

## 2. Content landscape today (build on this, don't duplicate)

| Layer | Exists now |
|---|---|
| Blog | `building-aethel-cloud-part-1`, `cilium-ebpf-wireguard-mesh`, `kubernetes-gateway-api-production` |
| Docs | 8 platform docs (architecture, networking, k8s, gitops, security, observability, SLOs) |
| Research | chaos maturity, multi-cloud failover (benchmark), wireguard mesh overhead (benchmark) |
| RFC / ADR | rfc-001 multi-cloud networking, rfc-002 gitops bootstrap · adr-0001 k8s compute, adr-0002 ArgoCD-over-Flux |
| Runbooks / Incidents | rnb-001 Kafka recovery · inc-039…042 |
| Releases / OSS | v2.13–v2.14 · 6 open-source repos (ArgoCD generators, Backstage templates, Terraform EKS module, Cilium policies, GitOps operator, Kafka exporter) |

**Roadmap strategy:** the existing one-off posts (`cilium-ebpf-wireguard-mesh`,
`kubernetes-gateway-api-production`) become *seeds* of their series — later
parts re-use and deepen them rather than rewriting.

## 3. Evidence & production pipeline (applies to every article)

Before an article can be scheduled as *ready*, its spec must be satisfied:

1. **Implementation work** — the lab/change is performed and left in a
   reproducible state (Terraform/k3s manifests in `hybrid-cloud/`, scripts in
   `scripts/`).
2. **Screenshots** — captured to `docs/screenshots/<slug>/` with a caption +
   reproduction steps in the article frontmatter/body.
3. **Diagrams** — Mermaid sources in `docs/architecture/sources/`, regenerated
   via `npm run diagrams`; explorer data in `src/data/architecture.ts`.
4. **Code** — inline snippets in the post must exist verbatim in the repo
   (a `grep`-checkable path is referenced, matching the "no claims" rule).
5. **Benchmarks** — methodology section (N runs, median + p95, environment,
   tool version) mirroring `research/multi-cloud-regional-failover.md`.
6. **Cross-links** — the post links the reference content it depends on
   (docs/RFC/ADR/incident/runbook) and is added to the sitemap automatically
   (content-collection driven).
7. **Gates** — `npm run check` green, `validate:hosting` green, broken-link
   crawl clean, Lighthouse a11y ≥ 98.

**Cadence:** 3 long-form posts/month is the capacity ceiling. Each month the
prior month's *implementation work* must already be committed; articles are
written from committed evidence, not alongside it.

---

## 4. Series catalog

| Code | Series | Parts (scheduled) | Theme | Anchors in repo |
|---|---|---|---|---|
| AET | Building AETHEL Cloud | 02–05 (part 1 exists) | Platform narrative spine | blog part 1, architecture.ts, releases |
| GIT | GitOps Deep Dive | 01–04 | Delivery automation | adr-0002, rfc-002, docs/gitops, oss gitops-operator |
| CIL | Cilium | 01–02 (one-off seeds exist) | eBPF networking & security | blog cilium, oss cilium-policies, rfc-001 |
| PGO | CloudNativePG | 01–03 | PostgreSQL on Kubernetes | docs/kubernetes-platform, incidents |
| OTL | OpenTelemetry | 01–04 | Observability | docs/observability, dashboard |
| TFE | Terraform | 01–03 | IaC at scale | oss terraform-aws-eks-module, docs/infra-networking |
| OCI | OCI | 01–02 | Oracle Cloud | projects/oci-k3s-dr, hybrid-cloud/terraform |
| AWS | AWS | 01–02 | AWS | docs/infra-networking (cloud footprint) |
| GCP | Google Cloud | 01–02 | GCP | docs/infra-networking, rfc-001 |
| PLT | Platform Engineering | 01 | Platform practice | engineering dashboard, aethel/developer-platform |
| IDP | Internal Developer Platform | 01 | The concrete product | oss backstage-templates, aethel/developer-platform |
| SRE | SRE | 01–03 | Reliability practice | docs/reliability-slos, incidents inc-039…042 |
| CHA | Chaos Engineering | 01–02 | Resilience verification | research/chaos-maturity, opsdesk-chaos |
| DR | Disaster Recovery | 01–03 | Recovery & drills | research/failover, projects/oci-k3s-dr, hybrid-cloud/docs/dr |

---

## 5. Editorial calendar — Aug 2026 → Jul 2027

Priority: **P0** = flagship/required, **P1** = standard, **P2** = stretch.
Effort: S < 2 days · M = 3–5 days · L = 1–2 weeks (includes evidence work).

| Month | Article | Series | Priority | Effort | Collection |
|---|---|---|---|---|---|
| Aug 2026 | GIT-01 App-of-Apps at 50 Services | GitOps | P0 | M | blog |
| Aug 2026 | OTL-01 OpenTelemetry Collector: The Pipeline | OpenTelemetry | P0 | M | blog |
| Aug 2026 | AET-02 Building the Network Backbone | AETHEL | P0 | L | blog |
| Sep 2026 | CIL-01 Cilium Network Policies | Cilium | P0 | M | blog |
| Sep 2026 | GIT-02 Progressive Delivery with Argo Rollouts | GitOps | P0 | M | blog |
| Sep 2026 | PGO-01 CloudNativePG: HA PostgreSQL | CloudNativePG | P0 | L | blog |
| Oct 2026 | TFE-01 Terraform Module Design | Terraform | P1 | M | blog |
| Oct 2026 | OTL-02 Distributed Tracing at Scale | OpenTelemetry | P1 | M | blog |
| Oct 2026 | AET-03 Building the Observability Stack | AETHEL | P0 | L | blog |
| Nov 2026 | CIL-02 WireGuard Encryption Deep Dive | Cilium | P1 | M | blog |
| Nov 2026 | PGO-02 Backups & Point-in-Time Recovery | CloudNativePG | P0 | M | blog |
| Nov 2026 | GIT-03 Secrets: External Secrets + Vault | GitOps | P1 | M | blog |
| Dec 2026 | SRE-01 SLOs That Matter | SRE | P0 | M | blog |
| Dec 2026 | CHA-01 Designing Chaos Experiments | Chaos Engineering | P1 | M | blog |
| Dec 2026 | TFE-02 Remote State, Locking & Collaboration | Terraform | P2 | S | blog |
| Jan 2027 | DR-01 Backup Strategy: 3-2-1 for Kubernetes | DR | P0 | M | blog |
| Jan 2027 | OTL-03 Metrics & the Prometheus Bridge | OpenTelemetry | P1 | M | blog |
| Jan 2027 | AET-04 Building the Data Platform | AETHEL | P0 | L | blog |
| Feb 2027 | GCP-01 GKE Foundations: Autopilot vs Standard | Google Cloud | P1 | M | blog |
| Feb 2027 | SRE-02 Error Budgets & Alerting | SRE | P1 | M | blog |
| Feb 2027 | GIT-04 Multi-Cluster GitOps | GitOps | P1 | L | blog |
| Mar 2027 | AWS-01 EKS Foundations | AWS | P1 | M | blog |
| Mar 2027 | CHA-02 Running Game Days | Chaos Engineering | P2 | S | blog |
| Mar 2027 | PGO-03 Connection Pooling & Performance | CloudNativePG | P1 | M | blog |
| Apr 2027 | OCI-01 OKE Foundations | OCI | P1 | M | blog |
| Apr 2027 | TFE-03 Policy as Code: OPA/Checkov | Terraform | P1 | M | blog |
| Apr 2027 | DR-02 Restore Verification Drills | DR | P0 | M | blog |
| May 2027 | PLT-01 Internal Developer Platform Foundations | Platform Engineering | P0 | M | blog |
| May 2027 | GCP-02 Workload Identity & IAM | Google Cloud | P1 | M | blog |
| May 2027 | AET-05 Building the Developer Platform | AETHEL | P0 | L | blog |
| Jun 2027 | AWS-02 Karpenter & Cost Optimization | AWS | P1 | M | blog |
| Jun 2027 | OTL-04 Logs & Context Propagation | OpenTelemetry | P1 | M | blog |
| Jun 2027 | OCI-02 Disaster Recovery on OCI | OCI | P1 | M | blog |
| Jul 2027 | DR-03 Multi-Cloud Failover Playbook | DR | P0 | M | blog |
| Jul 2027 | IDP-01 Golden Paths with Backstage | IDP | P1 | M | blog |
| Jul 2027 | SRE-03 Incident Response & Blameless Postmortems | SRE | P1 | M | blog |

**Rhythm:** one *flagship* (P0) narrative or platform post per month, one
hands-on technology post, one practitioner/operations post. AETHEL parts (02,
03, 04, 05) bookend each quarter and consume the output of the technology
series (networking → observability → data → developer platform).

---

## 6. Per-article production specs

Legend for the required-artifact fields:
**Out** outline · **Shots** required screenshots · **Diagrams** required
diagrams · **Code** required code · **Impl** required implementation work ·
**Bench** required benchmarks · **Deps** publication dependencies.

### GitOps Deep Dive

#### GIT-01 — App-of-Apps at 50 Services (P0)
- **Out:** Why a single ArgoCD Application broke down at 50 services → the
  app-of-apps pattern → ApplicationSet generators → repo layout → sync windows
  and health gates → observability of sync state.
- **Shots:** ArgoCD application tree for one service; ApplicationSet rendered
  apps list; sync-history diff view; a failed-sync health screen.
- **Diagrams:** Mermaid: app-of-apps hierarchy (bootstrap → generators →
  per-service apps); Git→ArgoCD→cluster convergence sequence.
- **Code:** Full bootstrap ArgoCD `ApplicationSet` + Kustomize overlay tree in
  `hybrid-cloud/kubernetes/`.
- **Impl:** Stand up 2-node k3s + ArgoCD; register 6 sample services via
  ApplicationSet generators (git + cluster generators); enforce health gates.
- **Bench:** Time to sync N=50 generated apps (median/p95, cold vs warm cache);
  number of `kubectl`/UI operations to add a service (before vs after).
- **Deps:** `adr-0002`, `rfc-002`, `docs/gitops-continuous-delivery.md`,
  `open-source/argocd-applicationset-generators.md`, `blog/building-aethel-cloud-part-1`.

#### GIT-02 — Progressive Delivery with Argo Rollouts (P0)
- **Out:** Canary vs blue-green decision → Rollouts CRD → analysis templates
  (Prometheus) → automated rollback → progressive strategies in GitOps.
- **Shots:** Rollout status/paused states; canary step weights; analysis run
  "failed → rollback" timeline; rollback diff.
- **Diagrams:** Mermaid: canary step-by-step traffic split with analysis
  checks; rollback sequence.
- **Code:** Rollout manifest + AnalysisTemplate + metric queries.
- **Impl:** Deploy Argo Rollouts on k3s; wire a sample service to canary with
  Prometheus metric analysis; induce a failing metric and capture auto-rollback.
- **Bench:** Deploy time and success rate with/without progressive delivery;
  MTTR of a bad release (auto-rollback vs manual).
- **Deps:** `GIT-01`, `docs/reliability-slos.md`, `inc-040`, `inc-041`.

#### GIT-03 — Secrets: External Secrets + Vault (P1)
- **Out:** Why secrets don't belong in Git → External Secrets Operator →
  Vault provider → rotation → audit → disaster (secret recovery).
- **Shots:** ESO SecretStore/ExternalSecret status; Vault UI secret tree;
  rotation timeline (secret version bump); audit log excerpt.
- **Diagrams:** Mermaid: SecretStore → Vault → pod mount flow; rotation
  sequence.
- **Code:** SecretStore, ExternalSecret, Vault policy, rotation script.
- **Impl:** Run Vault (dev→prod mode) on k3s; install ESO; migrate 3 services
  from plain ConfigMap secrets; automate 30-day rotation.
- **Bench:** Time to rotate a secret across 50 services; secret sync latency
  (p95); stale-secret exposure window before/after.
- **Deps:** `docs/security-model.md`, `GIT-01`, `hybrid-cloud/docs/security.md`.

#### GIT-04 — Multi-Cluster GitOps (P1)
- **Out:** One Git repo, many clusters → per-cluster overlays → cluster
  bootstrap/drifts → Git as source of truth across GCP/AWS/OCI → reconciliation
  at mesh level.
- **Shots:** ArgoCD multi-cluster projects view; per-cluster app trees; a
  drift-detection report; cluster registration list.
- **Diagrams:** Mermaid: single repo → three clusters (overlays); drift →
  reconcile loop.
- **Code:** Cluster registry, per-cluster `ApplicationSet`, Kustomize overlay
  layering.
- **Impl:** Extend the k3s lab to a second k3s "region"; point both at one
  ArgoCD; inject out-of-band change and capture auto-revert.
- **Bench:** Convergence time after drift injection (per cluster); repo-to-live
  latency across clusters.
- **Deps:** `rfc-001`, `docs/system-architecture.md`, `CIL-01`, `AET-02`.

### Cilium

#### CIL-01 — Cilium Network Policies: Zero-Trust East-West (P0)
- **Out:** Default-deny East-West → policy model (CiliumNetworkPolicy /
  Clusterwide) → identity-based rules → DNS/L7 policy → policy verification
  and CI.
- **Shots:** `kubectl get cnp` list; Hubble policy verdict log (allowed/denied);
  a blocked-connection log line; policy enforcement dashboard.
- **Diagrams:** Mermaid: before (flat L3) vs after (identity mesh); policy
  decision flow.
- **Code:** Default-deny + allow CNPs for the 5 AETHEL domains; Hubble
  observability config.
- **Impl:** On the k3s lab, enable Cilium (or reuse existing), apply
  default-deny, then allow only documented service paths; break a path and
  show it blocked.
- **Bench:** Packet throughput with vs without policy (iperf3); p95 latency
  impact of L7 policy; number of blocked attempts logged per hour.
- **Deps:** `blog/cilium-ebpf-wireguard-mesh.md`, `open-source/cilium-network-policies.md`,
  `docs/security-model.md`, `rfc-001`.

#### CIL-02 — WireGuard Encryption Deep Dive (P1)
- **Out:** Canonicalize the existing one-off into the series: kernel-level
  encryption → key distribution via Cilium → performance vs IPsec → when to
  reach for it.
- **Shots:** `cilium encrypt status`; node key pair list; throughput graphs.
- **Diagrams:** Mermaid: unencrypted vs WireGuard path; key exchange flow.
- **Code:** Cilium config enabling native-WireGuard; verification commands.
- **Impl:** On a two-node k3s, toggle native-WireGuard and re-run the existing
  benchmark methodology from `research/wireguard-cluster-mesh-overhead.md`.
- **Bench:** iperf3 throughput/latency with encryption off/on; CPU cost (%)
  of WireGuard at line rate.
- **Deps:** `research/wireguard-cluster-mesh-overhead.md`, `CIL-01`,
  `blog/cilium-ebpf-wireguard-mesh.md`.

### CloudNativePG

#### PGO-01 — CloudNativePG: HA PostgreSQL (P0)
- **Out:** Operator model → HA topology (primary + replicas) → failover
  automation → backup integration (Barman) → why operator-managed Postgres.
- **Shots:** `kubectl get cluster` status; pod topology (primary/replica);
  failover transition log; pgAdmin/psql connectivity check.
- **Diagrams:** Mermaid: operator reconcile loop; HA failover sequence;
  replica quorum.
- **Code:** CNPG `Cluster` manifest, node affinity, PVC sizing, `psql`
  verification commands.
- **Impl:** Install CloudNativePG on k3s (or GKE); create a 3-instance HA
  cluster; kill the primary and observe automatic promotion.
- **Bench:** Failover time (PITR-ready: time to new primary accepting writes,
  median/p95 over 10 runs); sync replica lag; write throughput before/after
  failover.
- **Deps:** `docs/kubernetes-platform.md`, `AET-04`, `inc-042` (data-path
  incident pattern).

#### PGO-02 — Backups & Point-in-Time Recovery (P0)
- **Out:** Continuous WAL archiving → base backups → PITR → restore drills →
  retention/GC → restores into a fresh cluster.
- **Shots:** `pg_backup`/Barman backup list; restore timeline (`--recovery-target-time`);
  a successful restore log; retention schedule.
- **Diagrams:** Mermaid: WAL archiving → object store; PITR timeline.
- **Code:** CNPG backup configuration, scheduled backup CRD, restore commands.
- **Impl:** Configure base + WAL backups to a local S3-compatible store;
  run a restore to an arbitrary timestamp; verify data.
- **Bench:** Backup RPO (WAL lag); restore time vs data size (curve over 3
  sizes); restore-to-verify success rate.
- **Deps:** `PGO-01`, `DR-01`, `docs/reliability-slos.md`.

#### PGO-03 — Connection Pooling & Performance (P1)
- **Out:** Why pooling matters (connection churn) → PgBouncer patterns →
  transaction vs session pooling → `pgbench` methodology → tuning knobs.
- **Shots:** PgBouncer pool stats; pgbench output; connection count graph
  before/after.
- **Diagrams:** Mermaid: app → pooler → Postgres (transaction vs session).
- **Code:** PgBouncer config, CNPG pooler integration, `pgbench` script.
- **Impl:** Add PgBouncer sidecar/CNPG pooler; simulate 200 concurrent clients;
  compare pooled vs direct.
- **Bench:** `pgbench` TPS + p95 latency, pooled vs direct, at 50/100/200
  clients; connection-establishment overhead measured.
- **Deps:** `PGO-01`, `docs/kubernetes-platform.md`.

### OpenTelemetry

#### OTL-01 — OpenTelemetry Collector: The Pipeline (P0)
- **Out:** Collector architecture (receivers/processors/exporters) → agent vs
  gateway → batching/sampling/redaction → topology for a multi-cloud fleet.
- **Shots:** Collector config UI/log; pipeline metrics; dropped/exported span
  counts; memory profile.
- **Diagrams:** Mermaid: collector pipeline (receivers→processors→exporters)
  with batching; agent+gateway topology.
- **Code:** Collector config (OTLP, batch, memory_limiter, tail_sampling,
  redaction), deployment manifests.
- **Impl:** Deploy Collector as agent (DaemonSet) + gateway (Deployment) on
  k3s; send synthetic telemetry; exercise tail sampling and redaction.
- **Bench:** Export throughput & dropped-spans % under load; tail-sampling
  decision latency; collector memory ceiling (p95).
- **Deps:** `docs/observability.md`, `AET-03`, `dashboard.json`.

#### OTL-02 — Distributed Tracing at Scale (P1)
- **Out:** W3C context propagation → auto-instrumentation (Java/Go/Python) →
  sampling strategy → trace→log→metric correlation → tracing the Kafka path.
- **Shots:** Trace waterfall across 3 services + Kafka produce/consume;
  sampling decision log; trace exemplar on a metric.
- **Diagrams:** Mermaid: span tree across order-api → order-processor (Kafka);
  sampling decision tree.
- **Code:** Instrumentation config, sampling config, a small instrumented Go
  service (in repo).
- **Impl:** Instrument the existing architecture-explorer demo services or a
  3-service lab; produce/consume Kafka with propagated context; verify
  end-to-end spans.
- **Bench:** Sampling overhead (latency %) at 0/1/10/100% sample rate;
  trace-per-second ceiling before collector backpressure.
- **Deps:** `OTL-01`, `inc-042`, `src/data/architecture.ts` (Kafka topics).

#### OTL-03 — Metrics & the Prometheus Bridge (P1)
- **Out:** Metrics in OTel vs Prometheus native → `prometheusremotewrite` /
  `prometheusexporter` → exemplars → golden signals → mapping SLOs to metrics.
- **Shots:** PromQL query results; exemplar popup in Grafana; metric
  cardinality report.
- **Diagrams:** Mermaid: OTel → Prometheus → Grafana; RED vs USE mapping.
- **Code:** Metric export config, PromQL for SLO burn, alerting rules.
- **Impl:** Export OTel metrics to Prometheus; build a golden-signal dashboard
  for one service; add exemplars.
- **Bench:** Metric scrape size & cardinality impact; export latency p95;
  exemplar overhead.
- **Deps:** `OTL-01`, `docs/reliability-slos.md`, `SRE-01`.

#### OTL-04 — Logs & Context Propagation (P1)
- **Out:** Structured logging → OTel logs pipeline → trace-id correlation →
  log volume control → multi-cloud log shipping (Cloud Logging/CloudWatch/OCI).
- **Shots:** Correlated log line with trace_id; log→trace jump; volume/cost
  report.
- **Diagrams:** Mermaid: app → collector → three cloud log sinks; correlation
  flow.
- **Code:** Log processor config, JSON log format, sink exporters.
- **Impl:** Convert a sample service to structured logs; ship to 2 sinks;
  verify trace correlation; implement sampling to control cost.
- **Bench:** Log ingestion rate ceiling; correlation success rate; cost per
  1M logs (before/after sampling).
- **Deps:** `OTL-01`, `OTL-02`, `docs/observability.md`.

### Terraform

#### TFE-01 — Terraform Module Design (P1)
- **Out:** Module boundaries → composition vs inheritance → variables/outputs
  contracts → versioning → testing modules in CI (Terratest/tftest).
- **Shots:** `terraform graph` output; module registry/dependency view; a
  `terraform plan` diff highlighting module reuse.
- **Diagrams:** Mermaid: module dependency graph; root → child module call flow.
- **Code:** A reusable module (e.g., the existing EKS module) + a consuming
  root config.
- **Impl:** Refactor one hybrid-cloud root config into composable modules;
  add a CI test step that plans from a clean state.
- **Bench:** Plan time before/after modularization; blast-radius (resources
  touched) for a shared-module change; module test suite duration.
- **Deps:** `open-source/terraform-aws-eks-module.md`,
  `docs/infrastructure-networking.md`, `hybrid-cloud/terraform/`.

#### TFE-02 — Remote State, Locking & Collaboration (P2)
- **Out:** Why remote state → backend options (GCS/S3/OCI) → state locking →
  `terraform_remote_state` vs data sources → state security (encryption).
- **Shots:** State-lock contention error; state file versioning in bucket;
  `terraform state list` output.
- **Diagrams:** Mermaid: local vs remote state; locking sequence.
- **Code:** Backend configs for GCS/S3/OCI, lock troubleshooting commands.
- **Impl:** Migrate a lab workspace to a remote backend with locking;
  reproduce a lock conflict and resolve it.
- **Bench:** Apply duration with remote vs local state; lock contention
  resolution time; state download size.
- **Deps:** `TFE-01`, `docs/infrastructure-networking.md`.

#### TFE-03 — Policy as Code: OPA/Checkov (P1)
- **Out:** Guardrails at plan time → OPA/Conftest vs Checkov → deny-list
  patterns (public egress, tagging, instance types) → CI enforcement.
- **Shots:** A policy violation in CI (red build); `conftest test` output;
  a compliance report.
- **Diagrams:** Mermaid: plan → policy gate → apply; policy decision flow.
- **Code:** OPA policy set (3+ rules), Checkov config, CI step wiring.
- **Impl:** Add a policy gate to the hybrid-cloud CI; write rules for public
  egress + required tags; produce an intentional violation to prove the gate.
- **Bench:** Policy evaluation time per plan; false-positive rate over a
  sample of past plans; build time impact of the gate.
- **Deps:** `TFE-01`, `docs/security-model.md`, `hybrid-cloud/terraform/`.

### OCI / AWS / Google Cloud (provider series — one shared method)

All three series share the same outline skeleton (adapted per provider):
foundations → identity → networking → data/DR. They intentionally re-use the
AETHEL cloud-footprint data (`docs/infrastructure-networking.md`) so each
cloud post reads as "the AETHEL footprint on X", not an isolated how-to.

#### OCI-01 — OKE Foundations (P1)
- **Out:** OKE vs self-managed → cluster lifecycle (OKE control plane) →
  node pools & shapes → OCI VCN integration → IAM/instance principals.
- **Shots:** OKE cluster console; node pool list; `oci` CLI output.
- **Diagrams:** Mermaid: OKE cluster → VCN/subnets → node pools.
- **Code:** OCI Terraform (cluster + node pool) — extend `hybrid-cloud/terraform/oci/`.
- **Impl:** Provision a non-production OKE cluster via Terraform; deploy the
  existing sample service; document teardown.
- **Bench:** Cluster create time (median); node-pool scale-up time; control
  plane vs node cost split.
- **Deps:** `docs/infrastructure-networking.md`, `TFE-01`, `rfc-001`.

#### OCI-02 — Disaster Recovery on OCI (P1)
- **Out:** OCI object storage + Vault encryption → cross-region replication →
  restore into OKE → the OCI leg of the AETHEL DR story.
- **Shots:** Object-storage replication status; Vault key list; restore job log.
- **Diagrams:** Mermaid: backup → replicated bucket → restore → OKE.
- **Code:** Terraform for buckets + replication + Vault keys; restore script.
- **Impl:** Replicate a backup bucket across OCI regions; encrypt with Vault
  keys; run a restore-into-OKE drill.
- **Bench:** Replication lag (RPO); restore-to-serve time (RTO); encryption
  overhead on backup/restore.
- **Deps:** `DR-02`, `OCI-01`, `projects/oci-k3s-dr.md`,
  `hybrid-cloud/docs/disaster-recovery.md`.

#### AWS-01 — EKS Foundations (P1)
- **Out:** EKS control-plane model → managed node groups vs Fargate →
  VPC CNI + security groups for pods → IRSA (IAM Roles for SA).
- **Shots:** EKS console/cluster status; `aws eks describe` output; IRSA
  annotation check.
- **Diagrams:** Mermaid: EKS → VPC → node groups → IRSA flow.
- **Code:** Terraform EKS (reuse the repo's EKS module) + IRSA manifest.
- **Impl:** Provision EKS via the existing `terraform-aws-eks-module`; deploy
  a service with IRSA; verify pod-level IAM.
- **Bench:** Cluster create time; node group scale-up; IRSA token fetch
  latency.
- **Deps:** `open-source/terraform-aws-eks-module.md`, `TFE-01`,
  `docs/infrastructure-networking.md`.

#### AWS-02 — Karpenter & Cost Optimization (P1)
- **Out:** Over-provisioning pain → Karpenter provisioning model → scheduling
  constraints & consolidation → cost allocation (Savings Plans + Spot mix).
- **Shots:** Karpenter NodePool status; `karpenter` scheduling decisions log;
  cost-by-workload report.
- **Diagrams:** Mermaid: unschedulable pod → Karpenter → node provision →
  consolidation.
- **Code:** Karpenter NodePool + EC2NodeClass, workload scheduling config.
- **Impl:** Install Karpenter on the EKS lab; migrate a stateless workload to
  Spot + consolidation; capture before/after node count.
- **Bench:** Node count & cluster idle cost before/after (7-day sample);
  pod scheduling latency p95; consolidation savings %.
- **Deps:** `AWS-01`, `docs/infrastructure-networking.md` (spot policy).

#### GCP-01 — GKE Foundations: Autopilot vs Standard (P1)
- **Out:** Autopilot vs Standard trade-offs → GKE cluster lifecycle →
  Workload Identity (part 2 teaser) → managed node pools.
- **Shots:** GKE cluster console (Autopilot vs Standard); `gcloud container`
  output; node pool auto-scaling events.
- **Diagrams:** Mermaid: GKE control plane (managed) → node pools → workloads.
- **Code:** Terraform for a GKE cluster (both modes), `kubectl` verification.
- **Impl:** Provision Standard + Autopilot clusters; run the same sample
  workload on both; compare.
- **Bench:** Cluster create time; node autoscaling reaction time; cost per
  workload-hour (Autopilot vs Standard).
- **Deps:** `docs/infrastructure-networking.md`, `TFE-01`, `rfc-001`.

#### GCP-02 — Workload Identity & IAM (P1)
- **Out:** Service accounts vs keys → Workload Identity Federation (WIF) →
  per-workload least privilege → the CI deployment path (matches repo CI).
- **Shots:** WIF pool/provider config; `gcloud auth` exchange log; IAM policy
  binding list; a no-keys CI run.
- **Diagrams:** Mermaid: workload → WIF pool → impersonation → GCP API; key vs
  WIF side-by-side.
- **Code:** WIF pool/provider Terraform, workload manifests, CI wiring.
- **Impl:** Replace a service-account key with WIF in a lab CI run; scope a
  workload to one bucket.
- **Bench:** Credential exchange latency; key-rotation cost eliminated;
  blast-radius comparison (key vs WIF) as a table.
- **Deps:** `docs/security-model.md`, `GCP-01`, `.gitea/workflows/hybrid-cloud.yml`.

### Platform Engineering / Internal Developer Platform

#### PLT-01 — Internal Developer Platform Foundations (P0)
- **Out:** IDP ≠ portal → capability model (compute, data, delivery, observability)
  → golden paths → platform KPIs (adoption, self-service %, MTTR) → the
  platform team contract.
- **Shots:** Platform capabilities map (from aethel/developer-platform);
  adoption dashboard; DORA panel.
- **Diagrams:** Mermaid: platform capabilities → golden paths → consumer teams;
  KPI tree.
- **Code:** Not applicable (no code) — the post is an architecture-of-practice
  piece grounded in the dashboard.
- **Impl:** Consolidate existing AETHEL platform docs into the capability map;
  define 3 measurable KPIs; baseline them from `engineering/dashboard/`.
- **Bench:** Baseline KPIs: self-service adoption %, path-completion time,
  DORA (deploy freq, lead time, CFR, MTTR) — all from existing dashboard data.
- **Deps:** `engineering/dashboard/`, `aethel/developer-platform/`,
  `docs/platform-overview.md`, `AET-01`.

#### IDP-01 — Golden Paths with Backstage (P1)
- **Out:** Backstage as the front door → software templates → catalog
  (service ownership) → scaffolder action → techdocs → tying golden paths to
  the platform capabilities.
- **Shots:** Backstage catalog graph; template form + generated PR; a TechDocs
  page; ownership matrix.
- **Diagrams:** Mermaid: developer → Backstage → template → GitOps repo →
  ArgoCD → cluster; ownership graph.
- **Code:** Backstage catalog config, a scaffolder template, TechDocs config.
- **Impl:** Run Backstage (k3s or container); register the AETHEL services;
  build one template that creates a service repo + ArgoCD app.
- **Bench:** Path-to-production time: manual vs Backstage template (from
  decision to deployed service); template success rate; catalog completeness.
- **Deps:** `open-source/backstage-platform-templates.md`, `PLT-01`,
  `aethel/developer-platform/`, `GIT-01`.

### SRE

#### SRE-01 — SLOs That Matter (P0)
- **Out:** SLI selection (availability, latency, durability) → SLO targets →
  burn-rate alerting → error budget policy → the AETHEL SLO set.
- **Shots:** SLO dashboard (from `engineering/dashboard/`); burn-rate alert
  firing; error-budget exhaustion view.
- **Diagrams:** Mermaid: SLI → SLO → budget → alert flow; burn-rate windows.
- **Code:** Prometheus SLO/burn-rate rules (multiwindow), dashboard JSON.
- **Impl:** Implement burn-rate alerts for 3 existing SLOs on the k3s lab;
  trigger a budget burn and verify alert.
- **Bench:** Alert latency after budget breach; false-positive rate (sample);
  SLO attainment over a 30-day sample from dashboard data.
- **Deps:** `docs/reliability-slos.md`, `engineering/dashboard/`, `OTL-03`.

#### SRE-02 — Error Budgets & Alerting (P1)
- **Out:** Budget as a decision tool → on-call load → alert routing (severity,
  paging, runbooks) → the "when to page" matrix → post-incident budget review.
- **Shots:** On-call handoff/rotation view; alert routing rules; a page
  transcript vs a ticket-only event.
- **Diagrams:** Mermaid: event → classifier → page/ticket path; budget
  consumption over time.
- **Code:** Alertmanager routing tree, paging rules, runbook links.
- **Impl:** Wire Alertmanager routing on the lab; classify 10 real events
  (from inc-039…042) as page vs ticket; document decisions.
- **Bench:** Page rate before/after routing policy; MTTA (ack) improvement;
  budget-burn → page correctness.
- **Deps:** `SRE-01`, `inc-039…042`, `docs/runbooks/*`, `OTL-03`.

#### SRE-03 — Incident Response & Blameless Postmortems (P1)
- **Out:** Incident command structure → severity ladder → comms → timeline
  capture → blameless postmortem → action-item tracking → the AETHEL INC
  series as worked examples.
- **Shots:** Incident timeline (from `inc-0xx`); severity banner; action-item
  board; postmortem doc template.
- **Diagrams:** Mermaid: incident lifecycle (detect → page → respond → mitigate
  → review); IC/commander roles.
- **Code:** Postmortem template (matches `src/content/incidents/` schema),
  timeline tooling.
- **Impl:** Run a tabletop incident using one real INC; produce a postmortem
  with action items; wire action items to releases.
- **Bench:** MTTD/MTTA/MTTR from the INC set; action-item closure rate over 2
  releases; % of incidents with a completed postmortem.
- **Deps:** `inc-039…042`, `docs/runbooks/`, `SRE-02`, `releases/v2-13-1`.

### Chaos Engineering

#### CHA-01 — Designing Chaos Experiments (P1)
- **Out:** From "chaos monkey" to experiments with hypotheses → blast radius
  → steady-state hypothesis → experiment design (fault, duration, rollback) →
  the maturity ladder from `research/chaos-engineering-maturity.md`.
- **Shots:** Experiment plan template; a steady-state metric graph before/
  during/after; blast-radius UI.
- **Diagrams:** Mermaid: hypothesis → experiment → observe → rollback loop;
  blast-radius zones.
- **Code:** Chaos experiment manifests (e.g., Chaos Mesh or Litmus), rollback
  script.
- **Impl:** Install a chaos tool on the k3s lab; design one experiment with a
  falsifiable steady-state hypothesis; run it.
- **Bench:** Steady-state drift during fault injection; time-to-rollback;
  experiment repeatability (same result across 5 runs).
- **Deps:** `research/chaos-engineering-maturity.md`, `docs/reliability-slos.md`,
  `opsdesk-chaos` (project).

#### CHA-02 — Running Game Days (P2)
- **Out:** Game-day objectives → scenario library → roles & facilitation →
  grading against SLOs → follow-up backlog → making game days routine.
- **Shots:** Game-day agenda/runbook; scenario injector log; scorecard.
- **Diagrams:** Mermaid: game-day cycle (design → inject → observe → grade →
  backlog).
- **Code:** Scenario definitions (reuse chaos manifests), scorecard template.
- **Impl:** Run a 1-hour game day reusing an existing incident scenario
  (e.g., Kafka broker loss → `rnb-001`); grade the response.
- **Bench:** Response time vs SLO during the game day; number of action items
  produced; re-run improvement after fixes.
- **Deps:** `CHA-01`, `rnb-001`, `inc-042`, `SRE-03`.

### Disaster Recovery

#### DR-01 — Backup Strategy: 3-2-1 for Kubernetes (P0)
- **Out:** What to back up (state, config, k8s objects) → 3-2-1 for
  Kubernetes → tools (Velero, CNPG/Barman, object storage) → encryption →
  retention & cost.
- **Shots:** Backup job list; object-storage bucket layout; a restore job
  success; retention policy view.
- **Diagrams:** Mermaid: 3-2-1 topology (state → local + object store +
  off-site); backup schedule.
- **Code:** Velero schedule + backup-storage-location, CNPG backup config,
  retention policy.
- **Impl:** Stand up Velero on k3s with a local S3-compatible endpoint; back
  up a stateful app + its Postgres; restore both.
- **Bench:** Backup duration & size by workload; restore duration; RPO
  achieved (last backup age).
- **Deps:** `projects/backup-storage-recovery-operations.md`,
  `hybrid-cloud/docs/disaster-recovery.md`, `PGO-02`.

#### DR-02 — Restore Verification Drills (P0)
- **Out:** "Backup does not prove recoverability" → restore-to-verify →
  scheduled drills → drill types (full restore, PITR, cross-region) → drill
  grading.
- **Shots:** Drill schedule calendar; a drill report with timings; verification
  query output.
- **Diagrams:** Mermaid: drill pipeline (snapshot → restore → verify → report);
  RTO/RPO measurement points.
- **Code:** Drill automation script, verification queries, report template.
- **Impl:** Automate a monthly restore drill for the lab stateful stack;
  produce a drill report with measured RTO/RPO.
- **Bench:** Measured RTO/RPO across 6 drills (median/p95/trend); verification
  coverage %; recovery confidence score.
- **Deps:** `articles/backup-does-not-prove-recoverability.html`, `DR-01`,
  `PGO-02`, `projects/backup-storage-recovery-operations.md`.

#### DR-03 — Multi-Cloud Failover Playbook (P0)
- **Out:** Canonicalize the existing research benchmark into an operational
  playbook: failure declaration → health-check failover → mesh GlobalService →
  data integrity → failback → when NOT to failover.
- **Shots:** Failover runbook excerpt; health-check failover log; the 42s
  benchmark graph; failback checkpoints.
- **Diagrams:** Mermaid: failover sequence across GCP→AWS→OCI; decision tree
  (failover vs stay).
- **Code:** Failover automation (health checks, GlobalService), runbook
  commands.
- **Impl:** Re-run the failover benchmark methodology; turn the steps into a
  runbook; validate failback.
- **Bench:** Time-to-serve (RTO) + RPO across 10 runs (median/p95); failback
  time; false-positive failover rate.
- **Deps:** `research/multi-cloud-regional-failover.md`, `AET-02`, `CIL-01`,
  `docs/runbooks/`, `hybrid-cloud/docs/disaster-recovery.md`.

### Building AETHEL Cloud (narrative spine)

Each AETHEL part is a *retrospective synthesis* published only after the
underlying technology series has delivered its evidence. It reads as "here is
the decision, here is the measured outcome" and cross-links the tech posts.

#### AET-02 — Building the Network Backbone (P0)
- **Out:** From flat clusters to a mesh: Cilium + Cluster Mesh + WireGuard →
  Gateway API → the decision to skip Istio → measured outcome.
- **Shots:** Mesh topology view (from architecture explorer); gateway status;
  cross-cluster ping path.
- **Diagrams:** Mermaid: the AETHEL network backbone (3 clouds + mesh); reuse
  `assets/diagrams/engineering-landscape.svg`.
- **Code:** Referenced (not duplicated) from `CIL-01`/`CIL-02`.
- **Impl:** None new — synthesizes `CIL-01`, `CIL-02`, and the existing Cilium
  post; verify every claim has a committed artifact.
- **Bench:** East-west latency (intra vs cross-cluster), mesh overhead vs
  baseline, from the Cilium series results.
- **Deps:** `CIL-01`, `CIL-02`, `blog/cilium-ebpf-wireguard-mesh.md`,
  `rfc-001`, `architecture.ts`.

#### AET-03 — Building the Observability Stack (P0)
- **Out:** From logs-only to a unified stack: OTel pipeline, traces, metrics,
  the dashboard → the incident insight it bought → SLO wiring.
- **Shots:** The observability dashboard; a traced incident (from inc-0xx);
  trace→log correlation.
- **Diagrams:** Mermaid: full observability topology (agent → gateway →
  backends); correlation flow.
- **Code:** Referenced from `OTL-01..03` and `dashboard.json`.
- **Impl:** None new — synthesize `OTL-01…03`; validate against
  `inc-039…042`.
- **Bench:** MTTR before/after the stack (from INC set); trace coverage %;
  observability cost per request.
- **Deps:** `OTL-01`, `OTL-02`, `OTL-03`, `inc-040`, `inc-042`,
  `docs/observability.md`.

#### AET-04 — Building the Data Platform (P0)
- **Out:** Postgres as the backbone → CloudNativePG HA → backups/PITR →
  connection pooling → the data-path incidents it prevented.
- **Shots:** HA failover timeline; backup/restore success board; pooling stats.
- **Diagrams:** Mermaid: data platform topology (PG clusters, poolers, WAL →
  object store).
- **Code:** Referenced from `PGO-01..03`.
- **Impl:** None new — synthesize `PGO-01…03`; tie to `inc-042`.
- **Bench:** Failover time, RPO, restore time (from PGO series results);
  data-path MTTR.
- **Deps:** `PGO-01`, `PGO-02`, `PGO-03`, `inc-042`, `docs/kubernetes-platform.md`.

#### AET-05 — Building the Developer Platform (P0)
- **Out:** From "how do I deploy?" to golden paths: platform capabilities,
  Backstage, self-service GitOps, and the measured path-to-production.
- **Shots:** Backstage catalog; a template-generated deployment; DORA panel.
- **Diagrams:** Mermaid: developer journey (idea → golden path → production);
  platform capability map.
- **Code:** Referenced from `IDP-01`, `PLT-01`, `GIT-01`.
- **Impl:** None new — synthesize `PLT-01`, `IDP-01`, `GIT-01`.
- **Bench:** Path-to-production time, self-service %, DORA (from PLT/IDP
  results); adoption curve.
- **Deps:** `PLT-01`, `IDP-01`, `GIT-01`, `aethel/developer-platform/`.

---

## 7. Backlog — beyond Jul 2027 (not scheduled)

These parts complete each series and seed the next planning year. They are
listed so the calendar above stays focused.

| Series | Backlog parts |
|---|---|
| Cilium | CIL-03 Gateway API in production (canonicalize existing one-off), CIL-04 Hubble / L7 visibility |
| GitOps | GIT-05 GitOps security & supply-chain verification |
| CloudNativePG | PGO-04 Migrating to operator-managed Postgres |
| OpenTelemetry | OTL-05 OpenTelemetry + eBPF, OTL-06 cost & sampling at scale |
| Terraform | TFE-04 Testing Terraform (Terratest), TFE-05 Provider development |
| OCI | OCI-03 OCI networking (FastConnect, RAC) |
| AWS | AWS-03 EKS networking & Gateway API |
| Google Cloud | GCP-03 GKE Gateway API & multi-cluster |
| Platform Engineering | PLT-02 Platform KPIs & org model |
| IDP | IDP-02 Self-service infra (Terraform-backed), IDP-03 platform adoption |
| SRE | SRE-04 Capacity planning |
| Chaos Engineering | CHA-03 Chaos in CI (pipeline gating) |
| DR | DR-04 Recovery runbook library & annual drill program |
| AETHEL | AET-06 SRE hardening & the final 50-service retrospective |

---

## 8. Operating cadence & review gates

- **Monthly:** pick the month's 3 specs; complete their *implementation work*
  and commit evidence; only then write prose; `npm run check` + broken-link
  crawl + Lighthouse (a11y ≥ 98) before merge.
- **Quarterly:** after each AETHEL bookend (AET-02, AET-03, AET-04, AET-05),
  review which series delivered evidence and adjust the next quarter's picks.
- **Series integrity:** every post links its series index and its dependency
  posts (the site's `SeriesBanner` and `RelatedArticles` components enforce
  this visually).
- **Priority rule:** P0 items are the monthly floor; P1 fills capacity; P2 is
  bonus. A P0 slipping pushes P1/P2, never the other way.
