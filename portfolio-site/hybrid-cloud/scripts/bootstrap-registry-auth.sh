#!/usr/bin/env bash
set -Eeuo pipefail

namespace=hybrid-cloud
secret=gcp-artifact-registry

if ! kubectl get secret "${secret}" -n "${namespace}" >/dev/null 2>&1; then
  kubectl create secret generic "${secret}" \
    --namespace="${namespace}" \
    --type=kubernetes.io/dockerconfigjson \
    --from-literal=.dockerconfigjson='{}'
fi

job="registry-auth-bootstrap-$(date -u +%Y%m%d%H%M%S)"
kubectl create job --from=cronjob/registry-auth-refresh "${job}" -n "${namespace}"
kubectl wait --for=condition=complete "job/${job}" -n "${namespace}" --timeout=180s
printf 'private registry pull credential refreshed\n'
