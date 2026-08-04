#!/usr/bin/env bash
set -Eeuo pipefail
project="${1:-$(gcloud config get-value project)}"
gcloud container clusters list --project "${project}"
gcloud compute instances list --project "${project}" --filter='labels.goog-k8s-cluster-name:*'
gcloud compute disks list --project "${project}" --filter='labels.goog-k8s-cluster-name:*'
gcloud compute forwarding-rules list --project "${project}" --filter='name~gke'
