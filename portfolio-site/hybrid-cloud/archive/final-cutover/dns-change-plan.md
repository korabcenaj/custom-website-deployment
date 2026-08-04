# Cloudflare cutover record diff

Zone: `korab.space` (`<redacted-zone-id>`)
All records remain DNS-only. Unrelated `git` and ACME records are unchanged.

## CHANGE

| Name | Type | Before | After |
|---|---|---|---|
| `korab.space` | A | `<redacted-legacy-address>` | `<redacted-firebase-address>` |

## REMOVE

| Name | Type | Content |
|---|---|---|
| `www.korab.space` | A | `<redacted-legacy-address>` |

## ADD

| Name | Type | Content | TTL |
|---|---|---|---:|
| `www.korab.space` | CNAME | `<redacted-firebase-site>.web.app` | 300 |
| `korab.space` | TXT | `hosting-site=<redacted-firebase-site>` | 300 |
| `_acme-challenge.korab.space` | TXT | Firebase-provided validation token | 120 |
| `_acme-challenge.www.korab.space` | TXT | Firebase-provided validation token | 120 |

The two ACME token values are intentionally not committed; they are supplied
only in the Cloudflare API request and must be re-read from Firebase if a retry
is needed.
