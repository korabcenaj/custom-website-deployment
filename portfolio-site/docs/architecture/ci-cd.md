# CI/CD workflow topology

## Purpose and scope

This diagram identifies the transitions that must succeed for static-site and
container delivery. It is a workflow contract, not evidence that every defined
job has completed successfully.

- **Source:** `sources/ci-cd.mmd`
- **Generated output:** `generated/ci-cd.svg`

![Sanitized CI/CD workflow](generated/ci-cd.svg)

## Components and ownership boundaries

Source control owns branch history and review. The dev-only portfolio workflow
owns static checks and Firebase deployment. Self-hosted runners own test and
build execution; BuildKit and the private registry own image production and
storage; Kubernetes and Flux own rollout and reconciliation. Credentials and
environment approval cross separate trust boundaries at deployment and publish
steps.

## Data flow and failure paths

The static path is change → `dev` → schema/HTML/TypeScript/asset checks →
Firebase deployment → requests to the generated URL, apex, and `www`. The
container path is change → tests/lint → BuildKit → registry → manifest or GitOps
change → rollout/reconciliation → health check.

A failed validation blocks deployment. Authentication, build, push, manifest,
reconciliation, rollout, and endpoint checks fail at different ownership
boundaries and should be reported separately; a workflow definition alone does
not prove a job passed.

## Omissions and verification

Runner addresses, tokens, registry paths, environment IDs, secrets, and job
logs are omitted. Workflow and package-script sources were reviewed again on
24 July 2026. External GET checks confirmed the Firebase apex, canonical `www`
redirect, project catalogue, case-study route, and expected 404. The public
dual-GPU repository's latest validation and four-image workflows also passed,
but no blanket CI-success claim is made for private or unrelated repositories.

The workflow contract is also indexed in the [visualization catalogue](../visualization-index.md).

Regenerate and validate with `npm run diagrams && npm run diagrams:check`.
