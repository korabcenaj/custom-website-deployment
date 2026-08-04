# Visualization guidelines

This repository treats Mermaid sources as the authority and generated SVG as a
reviewable build artifact:

```text
docs/architecture/sources/*.mmd -> docs/architecture/generated/*.svg
                                  -> assets/diagrams/*.svg (public subset)
```

## Visual language

| Convention | Meaning |
| --- | --- |
| Solid arrow | Synchronous or primary flow |
| Dashed arrow | Asynchronous, optional, rollback, or dependency relationship |
| Dotted relationship | Monitoring, metadata, or control signal |
| Blue nodes | Public or request-path components |
| Green nodes | Cloud, monitoring, or validated controls |
| Purple nodes | Kubernetes, storage, or platform boundary |
| Amber nodes | Automation, manual action, pending, or cost decision |
| Red nodes | Security boundary, risk pattern, or failure path |
| Grey nodes | Legacy, removed, or rollback-only material |
| Cluster/subgraph | Trust, ownership, or system boundary |
| Cylinder shape | Persistent or object storage |

Color is never the only signal: labels, line styles, subgraphs, and explicit
legend text carry the meaning in monochrome output too.

## Public sanitization

Public diagrams contain logical names only. They must exclude internal IPs,
private DNS names, project numbers, account IDs, bucket names, service-account
names, tokens, credentials, private keys, encryption identities, raw kubeconfig
data, MAC addresses, and exploitable security findings. Internal diagrams may
show additional relationships but still never contain secret values or key
material.

## Accessibility and responsive use

Every generated SVG receives a `<title>`, `<desc>`, `role="img"`, and
`aria-labelledby`. Markdown pages add a textual summary below each image.
Public diagrams use responsive `viewBox` output and are placed in a scroll-safe
card; dense operational diagrams remain documentation-only.

## Source, review, and regeneration

Use lowercase kebab-case names and keep one source per architectural concept.
Verify the source against Terraform, Kubernetes manifests, scripts, CI, and
sanitized evidence before editing it. Run `npm run diagrams` after source
changes, inspect representative SVGs at mobile and desktop widths, then run
`npm run diagrams:check`. Never edit generated SVG by hand.

## Adding a diagram

1. Add a `.mmd` source and a metadata entry in `docs/visualization-index.md`.
2. Add title/description metadata in `scripts/generate-diagrams.sh`.
3. Add a focused Markdown page or embed it in the relevant runbook.
4. Decide explicitly whether it is public or internal-only.
5. Regenerate, validate XML/links/sanitization, and review the rendered output.
