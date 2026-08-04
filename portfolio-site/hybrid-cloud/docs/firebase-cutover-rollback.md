# Firebase cutover rollback

Rollback is justified only when the active Firebase path cannot serve the
required site safely: trusted TLS fails, required assets or routes fail, or the
apex and redirect cannot be recovered within the agreed window. On 16 July
2026, the apex returned HTTP 200 with Firebase Hosting headers and `www`
redirected to it.

The post-cleanup rollback path has not been tested. The
[15 July legacy-resource archive](../archive/final-cutover/google-legacy-resources.json)
is a redacted inventory, not executable configuration. The old Cloud Run
service, load-balancer graph, certificate, and reserved IP were recorded as
removed. The static bucket was recorded as retained pending a retention
decision, but Google Cloud API inventory was not refreshed on 16 July.

Before changing DNS:

1. Obtain approval and a fresh Google Cloud and Cloudflare inventory.
2. Confirm that the retained content still exists and is the intended release.
3. Reconstruct one reviewed HTTPS hosting path. Do not recreate both the former
   static load balancer and the redundant Cloud Run path by default.
4. Verify the new endpoint directly, record its authoritative address, and
   confirm a trusted certificate strategy.
5. Re-read the current Cloudflare record IDs; never reuse redacted IDs or the
   deleted legacy address from the archive.

Only after those checks should an operator adapt and run the DNS change. The
following template is intentionally incomplete and must use freshly authorized
values:

```bash
set -Eeuo pipefail
token="$(kubectl get secret -n cert-manager cloudflare-api-token-secret -o jsonpath='{.data.api-token}' | base64 -d)"
zone="${CLOUDFLARE_ZONE_ID:?set the authorized zone ID}"
address="${ROLLBACK_ADDRESS:?set the newly verified rollback address}"

curl --fail --silent --show-error -X PUT \
  -H "Authorization: Bearer ${token}" -H 'Content-Type: application/json' \
  "https://api.cloudflare.com/client/v4/zones/${zone}/dns_records/${CURRENT_APEX_RECORD_ID:?set the current apex record ID}" \
  --data '{"type":"A","name":"korab.space","content":"'"${address}"'","ttl":300,"proxied":false}' >/dev/null

curl --fail --silent --show-error -X DELETE \
  -H "Authorization: Bearer ${token}" \
  "https://api.cloudflare.com/client/v4/zones/${zone}/dns_records/${CURRENT_WWW_RECORD_ID:?set the current www record ID}" >/dev/null

curl --fail --silent --show-error -X POST \
  -H "Authorization: Bearer ${token}" -H 'Content-Type: application/json' \
  "https://api.cloudflare.com/client/v4/zones/${zone}/dns_records" \
  --data '{"type":"A","name":"www.korab.space","content":"'"${address}"'","ttl":300,"proxied":false}' >/dev/null
```

Then verify both public resolvers and authoritative nameservers, trusted HTTPS,
hostname SANs, the homepage, project and article routes, static assets, headers,
redirect behavior, and monitoring. Record the new address and rollback outcome;
do not describe the procedure as validated until this full reconstruction has
actually succeeded.
