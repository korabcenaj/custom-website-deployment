# Backup verification

![Backup and restore lifecycle](../architecture/generated/backup-restore.svg)

## Preconditions

- Use an account authorized to inspect the private backup bucket and the
  `hybrid-cloud` namespace.
- Set `BACKUP_BUCKET` locally; do not paste the bucket name into tickets or
  public command output.
- Keep shell tracing disabled. The workflow handles short-lived credentials and
  must never print them.

## Procedure

1. Check the schedule and most recent Job:

   ```bash
   kubectl get cronjob k3s-encrypted-backup -n hybrid-cloud
   kubectl get jobs -n hybrid-cloud \
     -l app.kubernetes.io/name=k3s-backup --sort-by=.metadata.creationTimestamp
   ```

2. Inspect the selected Job log. Capture the object path from that Job's
   structured success record so the remote check refers to the same run; redact
   the path before sharing it.

   ```bash
   BACKUP_OBJECT="$(
     kubectl logs -n hybrid-cloud "job/${JOB_NAME:?set the completed Job name}" |
       jq -r 'select(.event == "hybrid_backup" and .status == "success") | .object' |
       tail -n 1
   )"
   test -n "${BACKUP_OBJECT}"
   ```

3. Describe that exact object and compare its size with the byte count from the
   same success record:

   ```bash
   gcloud storage objects describe \
     "gs://${BACKUP_BUCKET:?set the private bucket}/${BACKUP_OBJECT}" \
     --format='value(name,size,createTime)'
   ```

   `hybrid-cloud/scripts/verify-backup.sh` lists only `daily/*.age`; use it for a
   daily-prefix audit, not to identify a Sunday `weekly/` or first-of-month
   `monthly/` object.
4. Review the Terraform lifecycle rules separately; object presence does not
   prove retention policy.

## Expected result

The CronJob is not suspended, the latest Job completed, the remote encrypted
object exists, and its recorded size matches the upload result. These checks
confirm job completion and object transfer only.

## Failure and escalation

- Stop if the Job failed, no object exists, or the sizes differ. Preserve the
  Job events and logs before retrying.
- Do not delete the failed Job or remote object until the failure has been
  classified as collection, encryption, federation, upload, or logging.
- Run one manually created test Job only after checking concurrency and the
  effect on retention; repeated retries can hide the original failure.
- Escalate missing cloud access or lifecycle drift to the cloud-resource owner.

## Boundary

The archive is an allowlisted configuration inventory. It excludes Secret
objects and records only ConfigMap names and keys, but workload specifications
can still contain literal values in fields such as environment variables,
arguments, or annotations. Keep the archive encrypted and treat it as
sensitive. It is not a volume, database, application, or complete cluster
backup. Follow [restore validation](restore-validation.md) to check
decryptability and archive contents. A matching object size is not a restore
test.
