#!/usr/bin/env bash
# ═══════════════════════════════════════════════════════════════
# sync-portfolio-from-cluster.sh
# ── Automated cluster discovery → portfolio content sync ──────
# ═══════════════════════════════════════════════════════════════
#
# Runs read-only kubectl commands against the live cluster,
# generates dashboard.json for the dashboard page, and updates
# portfolio HTML with current metrics.
#
# Usage:
#   ./scripts/sync-portfolio-from-cluster.sh          # Dry-run (print JSON)
#   ./scripts/sync-portfolio-from-cluster.sh --write  # Write dashboard.json
#
# Designed to run as a Kubernetes CronJob or CI pipeline step.
# Requires: kubectl, jq, python3

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(dirname "$SCRIPT_DIR")"
OUTPUT_FILE="${REPO_ROOT}/dashboard.json"
WRITE_MODE=false

if [[ "${1:-}" == "--write" ]]; then
  WRITE_MODE=true
fi

echo "🔍 Discovering cluster state..." >&2

# ── Cluster Info ─────────────────────────────────
K8S_VERSION=$(kubectl version --short 2>/dev/null | grep Server | awk '{print $3}' || echo "unknown")
NODES_JSON=$(kubectl get nodes -o json 2>/dev/null || echo '{"items":[]}')
NODES_TOTAL=$(echo "$NODES_JSON" | jq '.items | length')
NODES_READY=$(kubectl get nodes --no-headers 2>/dev/null | grep -c " Ready" || echo 0)
PODS_JSON=$(kubectl get pods -A -o json --no-headers 2>/dev/null || echo '{"items":[]}')
PODS_TOTAL=$(echo "$PODS_JSON" | jq '.items | length')
PODS_RUNNING=$(kubectl get pods -A --no-headers 2>/dev/null | grep -c "Running" || echo 0)
NAMESPACES=$(kubectl get ns --no-headers 2>/dev/null | wc -l)
DEPLOYMENTS=$(kubectl get deployments -A --no-headers 2>/dev/null | wc -l)
STATEFULSETS=$(kubectl get statefulsets -A --no-headers 2>/dev/null | wc -l)
DAEMONSETS=$(kubectl get daemonsets -A --no-headers 2>/dev/null | wc -l)
INGRESSES=$(kubectl get ingress -A --no-headers 2>/dev/null | wc -l)
SERVICES=$(kubectl get svc -A --no-headers 2>/dev/null | wc -l)
PVCS=$(kubectl get pvc -A --no-headers 2>/dev/null | wc -l)
NETPOLS=$(kubectl get networkpolicies -A --no-headers 2>/dev/null | wc -l)
CRDS=$(kubectl get crd --no-headers 2>/dev/null | wc -l)
FLUX_KS=$(kubectl get kustomizations -A --no-headers 2>/dev/null | wc -l)
FLUX_GR=$(kubectl get gitrepositories -A --no-headers 2>/dev/null | wc -l)
HELM_RELEASES=$(helm list -A --no-headers 2>/dev/null | wc -l)
CERTS_TOTAL=$(kubectl get certificates -A --no-headers 2>/dev/null | wc -l)
CERTS_READY=$(kubectl get certificates -A --no-headers 2>/dev/null | grep -c "True" || echo 0)

# ── Node Resources ───────────────────────────────
NODE_DATA=$(kubectl top nodes --no-headers 2>/dev/null | awk '{printf "{\"name\":\"%s\",\"cpu_cores\":\"%s\",\"cpu_percent\":%d,\"mem_bytes\":\"%s\",\"mem_percent\":%d},", $1, $2, int($3), $4, int($5)}' | sed 's/,$//')

# ── App Health ───────────────────────────────────
APP_HEALTH=$(kubectl get deployments -A -o custom-columns=NAMESPACE:.metadata.namespace,NAME:.metadata.name,READY:.status.readyReplicas,DESIRED:.spec.replicas --no-headers 2>/dev/null | awk '{
  if ($3 == "<none>") $3 = 0;
  if ($4 == "<none>") $4 = 0;
  ready=$3; desired=$4;
  if (ready == "") ready = "null";
  if (desired == "") desired = "null";
  status="ok";
  if (ready < desired) status="warn";
  if (ready == 0 || ready == "null") status="err";
  printf "{\"ns\":\"%s\",\"name\":\"%s\",\"ready\":%s,\"desired\":%s,\"status\":\"%s\"},", $1, $2, ready, desired, status
}' | sed 's/,$//')

# ── Build JSON ───────────────────────────────────
TIMESTAMP=$(date -u +"%Y-%m-%dT%H:%M:%SZ")

DASHBOARD_JSON=$(cat <<EOF
{
  "generated_at": "${TIMESTAMP}",
  "cluster": {
    "version": "${K8S_VERSION}",
    "nodes_total": ${NODES_TOTAL},
    "nodes_ready": ${NODES_READY},
    "pods_total": ${PODS_TOTAL},
    "pods_running": ${PODS_RUNNING},
    "namespaces": ${NAMESPACES},
    "deployments": ${DEPLOYMENTS},
    "statefulsets": ${STATEFULSETS},
    "daemonsets": ${DAEMONSETS},
    "ingresses": ${INGRESSES},
    "services": ${SERVICES},
    "pvcs": ${PVCS},
    "networkpolicies": ${NETPOLS},
    "crds": ${CRDS},
    "flux_kustomizations": ${FLUX_KS},
    "flux_gitrepos": ${FLUX_GR},
    "helm_releases": ${HELM_RELEASES},
    "certs_total": ${CERTS_TOTAL},
    "certs_ready": ${CERTS_READY}
  },
  "nodes": [${NODE_DATA}],
  "app_health": [${APP_HEALTH}]
}
EOF
)

# ── Output ───────────────────────────────────────
if $WRITE_MODE; then
  echo "$DASHBOARD_JSON" | python3 -c "
import json, sys
data = json.load(sys.stdin)
# Pretty-print with sorted keys
print(json.dumps(data, indent=2, sort_keys=True))
" > "$OUTPUT_FILE"
  echo "✅ dashboard.json written to ${OUTPUT_FILE}" >&2
  echo "   Generated at: ${TIMESTAMP}" >&2
  echo "   Nodes: ${NODES_READY}/${NODES_TOTAL} ready" >&2
  echo "   Pods:  ${PODS_RUNNING}/${PODS_TOTAL} running" >&2
  echo "   Namespaces: ${NAMESPACES}" >&2
  echo "   Flux Kustomizations: ${FLUX_KS}" >&2
else
  echo "$DASHBOARD_JSON" | python3 -c "
import json, sys
data = json.load(sys.stdin)
print(json.dumps(data, indent=2))
"
fi
