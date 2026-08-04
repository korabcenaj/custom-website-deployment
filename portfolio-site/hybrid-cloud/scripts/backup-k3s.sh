#!/usr/bin/env bash
set -Eeuo pipefail
umask 077

: "${BACKUP_BUCKET:?BACKUP_BUCKET is required}"
: "${AGE_RECIPIENT:?AGE_RECIPIENT is required}"
: "${GCP_PROJECT_ID:?GCP_PROJECT_ID is required}"
: "${GOOGLE_APPLICATION_CREDENTIALS:?GOOGLE_APPLICATION_CREDENTIALS is required}"

# gcloud CLI commands need an active external-account configuration; this
# writes only renewable federation metadata to the pod's ephemeral /tmp.
gcloud auth login --cred-file="${GOOGLE_APPLICATION_CREDENTIALS}" --brief >/dev/null
gcloud config set project "${GCP_PROJECT_ID}" >/dev/null

work="$(mktemp -d)"
stamp="$(date -u +%Y%m%dT%H%M%SZ)"
day="$(date -u +%d)"
weekday="$(date -u +%u)"
prefix="daily"
if [[ "${day}" == "01" ]]; then prefix="monthly"; elif [[ "${weekday}" == "7" ]]; then prefix="weekly"; fi
object="${prefix}/${stamp}.tar.gz.age"

cleanup() { rm -rf "${work}"; }
emit() {
  local status="$1" size="${2:-0}"
  local payload
  payload="$(printf '{"event":"hybrid_backup","status":"%s","object":"%s","backup_size_bytes":%s,"timestamp":"%s"}' "${status}" "${object}" "${size}" "${stamp}")"
  printf '%s\n' "${payload}"
  gcloud logging write hybrid-k3s-backup "${payload}" --payload-type=json --severity="$( [[ "${status}" == success ]] && echo INFO || echo ERROR )" --project="${GCP_PROJECT_ID}" >/dev/null 2>&1 || true
}
failed() { emit failure 0; }
trap failed ERR
trap cleanup EXIT

mkdir -p "${work}/inventory"
kubectl get namespaces -o json | jq '{apiVersion,kind,items:[.items[]|{apiVersion,kind,metadata:{name:.metadata.name,labels:(.metadata.labels//{})},status:{phase:.status.phase}}]}' > "${work}/inventory/namespaces.json"
kubectl get nodes -o json | jq '{nodes:[.items[]|{name:.metadata.name,roles:[.metadata.labels|keys[]|select(startswith("node-role.kubernetes.io/"))],kubeletVersion:.status.nodeInfo.kubeletVersion,osImage:.status.nodeInfo.osImage,ready:[.status.conditions[]|select(.type=="Ready")|.status][0]}]}' > "${work}/inventory/nodes.json"

for namespace in hybrid-cloud portfolio-dev; do
  mkdir -p "${work}/inventory/${namespace}"
  kubectl get deploy,statefulset,daemonset,cronjob,service,ingress,networkpolicy -n "${namespace}" -o json \
    | jq 'del(.items[].metadata.managedFields,.items[].metadata.resourceVersion,.items[].metadata.uid,.items[].status) | del(.items[].spec.template.spec.imagePullSecrets)' \
    > "${work}/inventory/${namespace}/workloads.json"
  kubectl get configmap -n "${namespace}" -o json \
    | jq '{configMaps:[.items[]|{name:.metadata.name,keys:((.data//{})|keys)}]}' \
    > "${work}/inventory/${namespace}/configmap-inventory.json"
done

tar -C "${work}/inventory" -czf "${work}/backup.tar.gz" .
age -r "${AGE_RECIPIENT}" -o "${work}/backup.tar.gz.age" "${work}/backup.tar.gz"
size="$(stat -c %s "${work}/backup.tar.gz.age")"
gcloud storage cp "${work}/backup.tar.gz.age" "gs://${BACKUP_BUCKET}/${object}" --quiet
remote_size="$(gcloud storage objects describe "gs://${BACKUP_BUCKET}/${object}" --format='value(size)')"
[[ "${remote_size}" == "${size}" ]]
emit success "${size}"
