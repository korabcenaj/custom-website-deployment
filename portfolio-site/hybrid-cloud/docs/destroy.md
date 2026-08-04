# Safe destroy

Always confirm context and obtain a fresh plan. The Firebase site and custom
domains have `prevent_destroy`, which blocks a plan that would remove them. The
backup bucket has `force_destroy=false`; this prevents deletion while objects
remain, but it does not protect an empty bucket from an approved apply.

```bash
kubectl config current-context
kubectl delete -k kubernetes
kubectl delete secret gcp-artifact-registry -n hybrid-cloud --ignore-not-found

GOOGLE_CLOUD_QUOTA_PROJECT="${GCP_PROJECT_ID:?set the authorized project}" \
  terraform -chdir=terraform plan -destroy -out=/tmp/hybrid-destroy.tfplan
```

The Terraform plan will stop at the protected Firebase site or domains. Do not
treat `force_destroy=false` as a plan-time guard: after the Firebase protections
are deliberately removed, a plan can include bucket deletion, and the provider
rejects that deletion during apply only when objects remain. For an intentional
full teardown, first export required backups, review removal of the three
`prevent_destroy` blocks, decide explicitly whether bucket objects and the bucket
should be removed, create a new destroy plan, and apply only that saved plan.

The old static directory contains state but not its original configuration
files, so it cannot safely produce a fresh Terraform destroy plan. The
dependency-ordered commands in
[static-site-migration.md](static-site-migration.md) are a historical record of
the 15 July cleanup, not a current destroy plan. Do not repeat them without a
fresh Google Cloud inventory and an approved replacement or deletion plan.
Google Cloud credentials could not refresh during the 16 July review, so the
archive remains the latest cleanup evidence. Never use project-wide delete
commands.
