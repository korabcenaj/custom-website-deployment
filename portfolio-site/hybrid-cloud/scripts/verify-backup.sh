#!/usr/bin/env bash
set -Eeuo pipefail
: "${BACKUP_BUCKET:?BACKUP_BUCKET is required}"
latest="$(gcloud storage ls "gs://${BACKUP_BUCKET}/daily/*.age" | tail -n 1)"
test -n "${latest}"
gcloud storage objects describe "${latest}" --format='value(name,size,createTime)'
