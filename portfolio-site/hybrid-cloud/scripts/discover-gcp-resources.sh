#!/usr/bin/env bash
set -Eeuo pipefail
project="$(gcloud config get-value project)"; test -n "${project}"
echo "project=${project}"
gcloud container clusters list --project "${project}"
gcloud compute instances list --project "${project}"
gcloud compute disks list --project "${project}"
gcloud compute forwarding-rules list --project "${project}"
gcloud artifacts repositories list --project "${project}"
gcloud storage buckets list --project "${project}"
gcloud run services list --project "${project}"
