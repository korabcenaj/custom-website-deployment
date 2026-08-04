# Hybrid-Cloud k3s Backup and Static Delivery

This portfolio project uses Firebase Hosting for the static website and k3s for
scheduled, allowlisted configuration inventories encrypted with age before
upload to a private Google Cloud Storage bucket. Terraform owns Google Cloud
resources; Kustomize owns Kubernetes resources. This Terraform stack creates
no GKE cluster, VM, Cloud NAT, load balancer, reserved address, or Cloud Run
service.

The latest read-only platform check, on 24 July 2026, found all six k3s nodes
Ready, 12 HelmReleases and one Kustomization Ready, and all 10 PVCs Bound. It
also found the Flux Git source retrying an internal DNS dependency, an
incomplete Longhorn integration on the newest node, and degraded off-site
backup history. Treat this as a dated operating snapshot, not a permanent
topology or blanket-health claim.

## Architecture

The maintained visual source is `../docs/architecture/sources/hybrid-cloud.mmd`;
generated and public-safe SVGs are maintained by `npm run diagrams`.

- The `dev` workflow is configured to validate and deploy the static site and
  public-safe technical documentation to Firebase Hosting through short-lived
  CI federation.
- k3s projects renewable service-account tokens to a Google Workload Identity
  Pool. Uploaded public JWKS lets Google validate the private-cluster issuer.
- The manifests configure a dedicated registry identity to refresh a short-lived
  private Artifact Registry pull Secret every 30 minutes. This implementation
  creates and stores no Google service-account key.
- Terraform grants the backup identity create/get/list permissions on the
  backup bucket plus project log-writer permission; it does not grant object
  deletion.
- The backup CronJob is scheduled for 02:17 and 14:17 UTC. On 16 July 2026 it
  existed unsuspended, and its latest successful run was recorded at 14:17:53
  UTC. Its ServiceAccount could not get Kubernetes Secrets. Each run encrypts
  before upload, compares remote size, and uses daily, weekly, or monthly
  prefixes with 7, 28, or 90-day retention.

## Deploy

Before running these commands, render every environment placeholder in the
Kubernetes templates, refresh `terraform/k3s-jwks.json` from
`kubectl get --raw /openid/v1/jwks`, and confirm that no rendered Secret values
or private key material will enter Git.

```bash
terraform -chdir=terraform init
GOOGLE_CLOUD_QUOTA_PROJECT="${GCP_PROJECT_ID:?set the authorized project}" terraform -chdir=terraform plan
GOOGLE_CLOUD_QUOTA_PROJECT="${GCP_PROJECT_ID:?set the authorized project}" terraform -chdir=terraform apply
kubectl apply -k kubernetes
scripts/bootstrap-registry-auth.sh
```

The age identity is local-only and excluded from Git; only its public recipient
is rendered into the local ConfigMap. Move the identity to offline encrypted
storage after testing. Refresh and apply the JWKS configuration after any k3s
signing-key rotation. The repository keeps an empty JWKS placeholder rather
than publishing environment-specific public key metadata.

On 24 July 2026, `korab.space` returned HTTP 200 with Firebase Hosting headers,
`www.korab.space` redirected to the apex, the catalogue and a case-study route
returned HTTP 200, and an unknown route returned HTTP 404. Aggregate GCP
inventory confirmed active Firebase, WIF, three buckets, monitoring controls,
and no VM, GKE, Cloud Run, or Cloud SQL runtime. Ten ready snapshots, one
Artifact Registry repository, and the default network remain reviewable
migration residue rather than deletion approval. See
`docs/static-site-migration.md`. Environment-specific project, site, bucket,
identity, and DNS values stay outside the repository.
