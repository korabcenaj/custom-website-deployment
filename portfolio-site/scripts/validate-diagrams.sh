#!/usr/bin/env bash
set -Eeuo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
source_dir="${root}/docs/architecture/sources"
generated_dir="${root}/docs/architecture/generated"
public_dir="${root}/assets/diagrams"

for source in "${source_dir}"/*.mmd; do
  name="$(basename "${source}" .mmd)"
  test -s "${generated_dir}/${name}.svg" || { echo "missing generated SVG: ${name}.svg" >&2; exit 1; }
  xmllint --noout "${generated_dir}/${name}.svg"
done

for svg in "${generated_dir}"/*.svg "${public_dir}"/*.svg; do
  test -s "${svg}" || { echo "empty SVG: ${svg}" >&2; exit 1; }
  grep -q '<title id="diagram-title">' "${svg}" || { echo "SVG missing title: ${svg}" >&2; exit 1; }
  grep -q '<desc id="diagram-desc">' "${svg}" || { echo "SVG missing description: ${svg}" >&2; exit 1; }
  if grep -Eiq '(192\.168\.|10\.[0-9]+\.[0-9]+\.[0-9]+|172\.(1[6-9]|2[0-9]|3[01])\.|BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY|client_secret|api[_-]?key|password=)' "${svg}"; then
    echo "sensitive-looking content in public/generated SVG: ${svg}" >&2
    exit 1
  fi
done

if grep -RInE '(192\.168\.|10\.[0-9]+\.[0-9]+\.[0-9]+|172\.(1[6-9]|2[0-9]|3[01])\.|BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY|client_secret|api[_-]?key|password=)' "${public_dir}"; then
  echo "public diagram sanitization check failed" >&2
  exit 1
fi

bash "${root}/scripts/generate-diagrams.sh" --check
echo "diagram validation passed"
