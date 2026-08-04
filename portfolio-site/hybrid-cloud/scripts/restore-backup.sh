#!/usr/bin/env bash
set -Eeuo pipefail
test "$#" -eq 2 || { echo "usage: $0 gs://bucket/object.age /path/to/age-key" >&2; exit 2; }
work="$(mktemp -d)"; trap 'rm -rf "${work}"' EXIT
gcloud storage cp "$1" "${work}/backup.age" --quiet
age -d -i "$2" -o "${work}/backup.tar.gz" "${work}/backup.age"
tar -tzf "${work}/backup.tar.gz"
echo "Verified only. Extract and review before any kubectl apply."
