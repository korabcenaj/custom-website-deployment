#!/usr/bin/env bash
set -Eeuo pipefail
project="${1:-$(gcloud config get-value project)}"
gcloud container clusters list --project "${project}" --format='value(name)'
gcloud compute instances list --project "${project}" --format='value(name,status)'
gcloud compute addresses list --project "${project}" --filter='status=RESERVED' --format='value(name,address)'
gcloud compute routers nats list --router-region=europe-west1 --router=nonexistent --project "${project}" 2>/dev/null || true
