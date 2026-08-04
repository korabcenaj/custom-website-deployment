# Cloud cost review

![Terraform ownership map](../architecture/generated/terraform-ownership.svg)

## Preconditions

- Use read-only Billing and resource-inventory access for the authorized Google
  Cloud project.
- Treat the configured 5 PLN budget as an alert threshold, not a spending cap.
- Compare cloud inventory with both current Terraform and the 15 July 2026
  cleanup record; old state files are historical, not proof of live resources.
- Initialize providers without the remote backend before configuration
  validation; this runbook does not authorize state access or an apply.

## Procedure

1. Review configuration before querying live state:

   ```bash
   terraform -chdir=hybrid-cloud/terraform fmt -check -recursive
   terraform -chdir=hybrid-cloud/terraform init -backend=false
   terraform -chdir=hybrid-cloud/terraform validate
   hybrid-cloud/scripts/cost-safety-check.sh \
     "${GCP_PROJECT_ID:?set the authorized project}"
   ```

2. Confirm that Firebase Hosting remains the public delivery path and that the
   website does not require Cloud Run, GKE, Compute Engine, Cloud NAT, or a new
   external load balancer.
3. Inspect Cloud Storage lifecycle and noncurrent-version rules, Artifact
   Registry cleanup, log volume, uptime checks, alert policies, and the budget
   threshold configuration.
4. Check whether the static rollback bucket retained at the cutover still
   exists. If it does, record its owner, retention decision, and storage cost;
   it is outside the active hosting path.
5. Confirm notification channels separately. Alert policies without a channel
   do not deliver a notification.
6. Compare Billing export or console totals with the estimate, then record the
   period, currency, and services that produced the charge.

## Expected result

The active design has no unnecessary continuously billed delivery compute,
lifecycle and cleanup rules remain intentional, and each retained legacy
resource has an owner and removal decision. Actual Billing data—not the budget
or architecture estimate—provides the cost result.

## Failure and escalation

- Stop any proposed apply when the plan introduces unreviewed compute, NAT,
  addresses, load balancing, public storage, or broad IAM.
- Investigate unexpected spend by SKU and time window before changing multiple
  resources at once.
- Do not remove a rollback bucket until its contents, retention requirement,
  and replacement path have been reviewed.
- Escalate missing Billing visibility, absent notification ownership, or state
  drift to the account owner. This runbook never authorizes an apply or destroy.
