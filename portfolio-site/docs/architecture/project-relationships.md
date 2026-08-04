# Portfolio project relationships

## Purpose and scope

This page is a content map. It groups published projects by the engineering
questions they address and provides routes between related case studies. It is
not a platform topology, deployment graph, or statement of current system state.

- **Source:** `sources/project-relationships.mmd`
- **Generated output:** `generated/project-relationships.svg`

![Portfolio project relationships](generated/project-relationships.svg)

## Map components and ownership

The center node represents the self-managed k3s platform as a shared context.
Project nodes cover request paths, disaster recovery, RBAC, hybrid-cloud backup,
cluster lifecycle, observability/cost controls, and the heterogeneous inference
orchestrator. Capability nodes are editorial topics—troubleshooting,
reliability, security, cloud, automation, monitoring, distributed platforms,
and heterogeneous compute—not runtime services. `projects.json` owns project
titles and scope; case studies own the deeper evidence and limitations.

## Reading flow and failure paths

Read platform → project → engineering topic to locate relevant content. An edge
means “related to,” not “deployed with,” “depends on,” or “currently healthy.”
The operational failure mode for this map is editorial drift: a renamed project,
changed scope, or unsupported relationship must be corrected at the source and
regenerated.

## Omissions and verification

Employer/customer systems, private infrastructure, performance claims, live
health, and cross-project runtime dependencies are omitted. The map was reviewed
against the published project data and case studies on 24 July 2026; that date
verifies the content mapping only.

The portfolio's [project data](../../projects.json) remains the source for the
individual project descriptions.

Regenerate and validate with `npm run diagrams && npm run diagrams:check`.
