# Static-site migration

The completed Cloudflare cutover changed the production apex to the
Firebase-provided address and `www` to the Firebase CNAME. The 15 July 2026
Terraform state reports both domains as `HOST_ACTIVE` and `OWNERSHIP_ACTIVE`,
while certificate state was still `CERT_PROPAGATING`. On 16 July, an external
`curl` request completed trusted HTTPS, received HTTP 200 and Firebase Hosting
headers from the apex, and observed `www` redirecting to it. Google Cloud and
Firebase API inventory was not refreshed on 16 July because the local
credentials could not refresh.

## Recorded Cloudflare cutover

1. Replace the legacy apex A record with the Firebase-provided address (DNS-only).
2. Add the Firebase-provided apex TXT ownership record.
3. Remove the legacy `www` A record; add the Firebase-provided DNS-only CNAME.
4. Add the Firebase-provided `_acme-challenge.korab.space` and
   `_acme-challenge.www.korab.space` TXT records exactly as reported by
   Terraform/Firebase; never reuse an old ACME token.
5. Use DNS-only records during certificate provisioning unless Firebase shows
   that the Cloudflare proxy is supported for the active certificate.
6. Wait until Firebase reports both custom domains `HOST_ACTIVE` and
   `OWNERSHIP_ACTIVE`, then verify normal HTTPS and hostname SANs. Do not infer
   final certificate state from the 15 July Terraform record; the accepted
   HTTPS request is a separate 16 July observation, and issuer/SAN details were
   not retained by that check.

```bash
dig +short A korab.space
dig +short CNAME www.korab.space
dig +short TXT korab.space
curl -fsSI https://korab.space/
curl -fsSI https://www.korab.space/
curl -fsS https://korab.space/app.js >/dev/null
curl -fsS https://korab.space/manifest.json >/dev/null
curl -fsS https://korab.space/sw.js >/dev/null
```

Verify the homepage, articles, every project page, PNG/WebP, icon, PDF, offline
page, intentional 404 response, redirect behavior, mobile/desktop layout,
security/cache headers, certificate SANs, and absence of mixed content. During
cutover, also check the superseded origin's request logs for zero production
traffic after the DNS TTL window.

## Completed cleanup

The 15 July cleanup record reports that, after its documented DNS/HTTPS checks
and a post-TTL zero-traffic observation window, the following commands removed
the recorded legacy resources:

```bash
gcloud beta run domain-mappings delete --domain=www.korab.space \
  --region="${GCP_REGION}" --project="${GCP_PROJECT_ID}" \
  --platform=managed --quiet
gcloud run services delete portfolio-web --region=europe-west1 \
  --project="${GCP_PROJECT_ID}" --platform=managed --quiet
gcloud artifacts docker images delete \
  "${LEGACY_IMAGE_DIGEST}" \
  --delete-tags --quiet
```

The old static directory contains state but not its original configuration
files, so it cannot produce a trustworthy current plan. The archive reports
that the legacy load-balancer graph, managed certificate, and reserved IP were
removed in dependency order. It also records the static bucket as retained
pending a separate retention decision:

```bash
gcloud compute global-forwarding-rules delete "${LEGACY_HTTP_RULE}" "${LEGACY_HTTPS_RULE}" --global --project="${GCP_PROJECT_ID}" --quiet
gcloud compute target-http-proxies delete "${LEGACY_HTTP_PROXY}" --project="${GCP_PROJECT_ID}" --quiet
gcloud compute target-https-proxies delete "${LEGACY_HTTPS_PROXY}" --project="${GCP_PROJECT_ID}" --quiet
gcloud compute url-maps delete "${LEGACY_HTTP_MAP}" "${LEGACY_HTTPS_MAP}" --project="${GCP_PROJECT_ID}" --quiet
gcloud compute backend-buckets delete "${LEGACY_BACKEND_BUCKET}" --project="${GCP_PROJECT_ID}" --quiet
gcloud compute managed-ssl-certificates delete "${LEGACY_CERTIFICATE}" --project="${GCP_PROJECT_ID}" --quiet
gcloud compute addresses delete "${LEGACY_ADDRESS_NAME}" --global --project="${GCP_PROJECT_ID}" --quiet
```

The 15 July record says the successful `portfolio-web:v1` Cloud Build source
archive was removed. Cloud Build has no delete-build API, so its immutable
legacy build record remains; the managed bucket, remaining legacy source
archives, and active k3s backup build sources were preserved. These facts were
not reverified through Google Cloud APIs on 16 July. Post-cleanup rollback is an
untested manual reconstruction: the redacted inventory can scope review, but it
cannot recreate the old endpoint or deleted address by itself. Follow
[firebase-cutover-rollback.md](firebase-cutover-rollback.md) before changing
DNS.
