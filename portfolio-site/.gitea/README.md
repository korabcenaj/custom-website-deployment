# Gitea Actions CI/CD Setup

This portfolio uses **Gitea Actions** for two separate dev-only paths: BuildKit
builds a container image for the homelab k3s demo, and the hybrid-cloud
workflow validates and deploys the static Firebase release through short-lived
Workload Identity Federation credentials.

## Environments

| Environment | Branch | Where | Hostname |
|-------------|--------|-------|----------|
| **dev**     | `dev`  | Local k3s demo (portfolio-dev) and Firebase Hosting validation | `korab.space` / `www.korab.space` |
| **main**    | `main` | No deployment workflow | Pull-request validation only |

## Architecture

```
git push ──▶ Gitea Actions ──▶ validation
                ├─ dev: BuildKit image ──▶ Gitea registry ──▶ local k3s demo
                └─ dev: Terraform/Kustomize checks ──▶ Firebase Hosting
```

Images are built with BuildKit and pushed to the private Gitea Container
Registry for the homelab k3s demo. Public website delivery is static Firebase
Hosting; it does not use Cloud Run, a backend, or the k3s demo path.

### Kustomize Structure

```
deploy/k8s/
  base/                  # Shared K8s resources (deployment, service, etc.)
  overlays/
  dev/                 # Dev overlay — local demo hostname
```

## Workflows

| File | Trigger | Purpose |
|------|---------|---------|
| `.gitea/workflows/ci-cd.yml` | Push to `dev` | Build, push image to Gitea Container Registry, and update the local demo |
| `.gitea/workflows/hybrid-cloud.yml` | Push to `dev` | Validate static/infrastructure files, federate to Google Cloud, deploy Firebase Hosting |
| `.gitea/workflows/pr-validation.yml` | Pull request against `main` | TypeScript type-check, lint, Kaniko build test (no push) |

## Required Secrets

Set these in your Gitea repo: **Settings → Actions → Secrets**

| Secret | Description |
|--------|-------------|
| `GITEA_USERNAME` | Gitea username for container registry auth |
| `GITEA_PASSWORD` | Gitea personal access token for registry push |
| `GITOPS_TOKEN` | Gitea PAT with write access to GitOps repo |
| `GCP_PROJECT_ID` | Authorized Google Cloud project ID |
| `FIREBASE_SITE_ID` | Authorized Firebase Hosting site ID |
| `GCP_WIF_PROVIDER` | Workload Identity Federation provider resource |
| `GCP_DEPLOYER_SERVICE_ACCOUNT` | Federated deployer identity |
| `GITEA_OIDC_TOKEN` | Short-lived OIDC token supplied by the runner |

## Gitea Runner Requirements

The Gitea Actions runner must have:

1. **BuildKit access** — the runner-provided BuildKit endpoint for image builds
2. **Google Cloud CLI and Firebase CLI access** — required by the hybrid-cloud deployment workflow
3. **Network access** to:
   - the private Gitea host — Container Registry and repository archives
   - Google Cloud APIs — for Terraform validation, WIF authentication, and Firebase Hosting

## Local Kustomize Preview

```bash
# Preview rendered manifests per environment
kustomize build deploy/k8s/overlays/dev
kustomize build deploy/k8s/overlays/stage
kustomize build deploy/k8s/overlays/prod
```

## FluxCD GitOps

The Flux Kustomizations watch the GitOps repo (gitea/portfolio.git).
FluxCD auto-reconciles changes within 5 minutes.

```bash
# View Flux resources
flux get kustomizations -n flux-system
flux get sources git -n flux-system

# Force reconciliation
flux reconcile kustomization portfolio-web
flux reconcile kustomization portfolio-web-dev -n flux-system
flux reconcile kustomization portfolio-web-dev
```

## Ports & Network

| Service | URL | Port |
|---------|-----|------|
| Portfolio | local k3s demo / `korab.space` and `www.korab.space` (Firebase) | 80/443 |
| Gitea | private runner hostname | 80/443 |
| Gitea Container Registry | private runner hostname | 443 |
