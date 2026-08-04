# GKE removal

The unused two-node private cluster generated continuous VM and disk costs while
hosting no user workloads or persistent data. Its public-safe pre-deletion
configuration and dependency inventory, captured on 15 July 2026, are in
`../../archive/gke-removal/`.

At the time of GKE removal, the portfolio CDN, static bucket, IP, certificate,
and Artifact Registry repository were classified as unrelated and preserved.
The later Firebase cutover archive records removal of the legacy CDN path, IP,
and certificate while retaining the static bucket pending a retention decision.
Google Cloud API inventory was not refreshed on 16 July, so these are dated
archive findings rather than current cloud observations.
