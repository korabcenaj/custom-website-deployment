#!/usr/bin/env bash
set -Eeuo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
source_dir="${root}/docs/architecture/sources"
generated_dir="${root}/docs/architecture/generated"
public_dir="${root}/assets/diagrams"
config="${root}/docs/architecture/diagram-config.json"
mode="write"
if [[ "${1:-}" == "--check" ]]; then mode="check"; fi

sources=(
  engineering-landscape
  hybrid-cloud
  oci-k3s-dr
  dual-gpu-ai-orchestrator
  k3s-platform
  request-path
  service-path-analyzer
  backup-restore
  dr-dependencies
  ci-cd
  cluster-lifecycle
  observability
  security-controls
  storage
  terraform-ownership
  project-relationships
)
public=(engineering-landscape hybrid-cloud oci-k3s-dr dual-gpu-ai-orchestrator k3s-platform request-path backup-restore cluster-lifecycle project-relationships)

for name in "${sources[@]}"; do
  test -f "${source_dir}/${name}.mmd" || { echo "missing diagram source: ${name}.mmd" >&2; exit 1; }
done
command -v xmllint >/dev/null 2>&1 || { echo "xmllint is required to validate generated SVG" >&2; exit 1; }

renderer=()
if [[ "${MMDC_PINNED:-0}" == "1" ]] && command -v npx >/dev/null 2>&1; then
  renderer=(npx --yes --package=@mermaid-js/mermaid-cli@11.12.0 mmdc)
elif command -v "${MMDC_BIN:-mmdc}" >/dev/null 2>&1; then
  renderer=("${MMDC_BIN:-mmdc}")
elif command -v npx >/dev/null 2>&1; then
  renderer=(npx --yes --package=@mermaid-js/mermaid-cli@11.12.0 mmdc)
else
  echo "mmdc is required; install Mermaid CLI 11.12.0 or provide MMDC_BIN" >&2
  exit 1
fi

tmp_root=""
cleanup() { [[ -n "${tmp_root}" ]] && rm -rf "${tmp_root}"; }
trap cleanup EXIT
tmp_root="$(mktemp -d)"
puppeteer_config="${tmp_root}/puppeteer.json"
browser=""
if command -v chromium-browser >/dev/null 2>&1; then browser="$(command -v chromium-browser)"; elif command -v chromium >/dev/null 2>&1; then browser="$(command -v chromium)"; fi
if [[ -n "${browser}" ]]; then
  printf '{"headless":true,"executablePath":"%s","args":["--no-sandbox","--disable-setuid-sandbox","--disable-dev-shm-usage"]}\n' "${browser}" > "${puppeteer_config}"
else
  printf '%s\n' '{"headless":true,"args":["--no-sandbox","--disable-setuid-sandbox","--disable-dev-shm-usage"]}' > "${puppeteer_config}"
fi

target_root="${generated_dir}"
if [[ "${mode}" == "check" ]]; then target_root="${tmp_root}/generated"; fi
mkdir -p "${target_root}"

titles=(
  "Engineering Landscape"
  "Hybrid-Cloud Backup and Static Web Platform"
  "Hybrid-Cloud Kubernetes Disaster Recovery on OCI"
  "Heterogeneous GPU Inference Orchestrator"
  "Sanitized k3s Platform Topology"
  "Kubernetes Request Path"
  "Kubernetes Service Path Analyzer"
  "Backup and Restore Lifecycle"
  "Disaster-Recovery Dependencies"
  "CI/CD Delivery Workflows"
  "Cluster Startup and Shutdown"
  "Observability Architecture"
  "Security and Identity Controls"
  "Storage Architecture"
  "Terraform Ownership Map"
  "Project Relationship Map"
)
descriptions=(
  "Public delivery, Google Cloud, Oracle Cloud recovery, local k3s, automation, and observability boundaries."
  "Deployment, backup, management, monitoring, and security planes for the sanitized hybrid-cloud project."
  "Validated encrypted backup and isolated restore paths, implemented OCI controls, planned quotas, and externally blocked operational dependencies."
  "Queue-based API, job state, Intel vision, AMD language-model, runtime model, and observability boundaries; hosted checks do not prove GPU execution."
  "Logical k3s control plane, runtime, ingress, workloads, storage, monitoring, and backup relationships."
  "Request flow from DNS and MetalLB through Traefik, Service, EndpointSlice, Pod, and dependencies."
  "Analyzer stages and detectable service-path conditions; example findings are not current incidents."
  "Sanitized backup verification and restore inspection, clearly separating dry-run from actual restore."
  "Recovery dependencies and analyzer risk patterns across cluster, GitOps, storage, DNS, and restore."
  "Dev-only static delivery and container/Kubernetes delivery quality gates."
  "Controlled shutdown and startup sequences with linked operational failure paths."
  "Metrics, logs, probes, aggregation, dashboards, alert policies, and operator action."
  "Human, CI, WIF, IAM, Kubernetes, storage, encryption, and branch trust boundaries."
  "PVC, PV, primary/replica storage, encrypted off-site backup, lifecycle, and restore target."
  "Ownership split between Terraform, Kubernetes manifests, CI, manual actions, and legacy resources."
  "How platform projects combine into troubleshooting, reliability, security, cloud, automation, and monitoring evidence."
)

for index in "${!sources[@]}"; do
  name="${sources[index]}"
  out="${target_root}/${name}.svg"
  "${renderer[@]}" -q -i "${source_dir}/${name}.mmd" -o "${out}" -b transparent -c "${config}" -p "${puppeteer_config}" -I "diagram-${name}" 
  xmllint --noout "${out}"
  title="${titles[index]}"
  description="${descriptions[index]}"
  TITLE="${title}" DESCRIPTION="${description}" perl -0pi -e 's/role="graphics-document document"/role="img" aria-labelledby="diagram-title diagram-desc"/; s{(<svg\b[^>]*>)}{$1<title id="diagram-title">$ENV{TITLE}</title><desc id="diagram-desc">$ENV{DESCRIPTION}</desc>}' "${out}"
done

if [[ "${mode}" == "check" ]]; then
  for name in "${sources[@]}"; do
    cmp -s "${target_root}/${name}.svg" "${generated_dir}/${name}.svg" || { echo "stale generated diagram: ${name}.svg" >&2; exit 1; }
  done
  for name in "${public[@]}"; do
    cmp -s "${generated_dir}/${name}.svg" "${public_dir}/${name}.svg" || { echo "stale public diagram copy: ${name}.svg" >&2; exit 1; }
  done
  echo "diagram outputs are current (${#sources[@]} sources, ${#public[@]} public copies)"
  exit 0
fi

mkdir -p "${public_dir}"
for name in "${public[@]}"; do cp "${generated_dir}/${name}.svg" "${public_dir}/${name}.svg"; done
echo "generated ${#sources[@]} diagrams and ${#public[@]} public copies"
