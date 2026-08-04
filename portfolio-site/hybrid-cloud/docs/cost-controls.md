# Cost controls

The target design uses Firebase Hosting, a private Standard Storage backup
bucket, low-volume Cloud Logging metrics, a dashboard, an uptime check, and the
reused Artifact Registry repository. This Terraform stack creates no GKE, VM,
Cloud NAT, minimum instance, load balancer, reserved address, or second website
bucket. The 15 July 2026 cutover archive records that the previous static bucket
was retained outside this stack pending a separate retention decision.

The bucket deletes daily, weekly, and monthly prefixes after 7, 28, and 90 days
and noncurrent versions after 7 days. Artifact Registry deletes untagged images
after 7 days while keeping five recent versions. The 15 July inventory found no
Cloud Build trigger and recorded retained managed build storage and source
archives. A 5 PLN monthly budget has 25/50/75/90/100-percent thresholds. The
budget reports spend; it does not cap charges. Alert delivery also depends on
notification channels being configured.

The design target is approximately 0-5 PLN per month at low traffic, but this is
an estimate rather than measured savings or a guaranteed ceiling. Firebase,
Cloud Build, Logging, Monitoring, Artifact Registry, the backup bucket, and
retained legacy storage can all contribute usage. The 15 July archive reports
removal of the legacy external HTTPS load balancer and reserved IP; Google Cloud
API inventory was not refreshed on 16 July. Prices, exchange rates, traffic,
retention, and free-tier eligibility vary, so Cloud Billing is authoritative.
