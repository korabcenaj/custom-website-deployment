---
title: "Reliability & SLOs"
description: "How AETHEL Cloud defines and operates reliability: SLO targets, error budgets, incident response, and chaos engineering."
slug: "reliability-slos"
category: "Reliability"
tags: ["sre", "slo", "incident-response", "reliability", "chaos"]
order: 1
draft: false
updated: 2026-06-24
---

## Reliability Targets

| Metric | Target |
|:---|:---|
| Availability (p99) | 99.97% rolling 90 days |
| Mean Time To Recover (MTTR) | 4m 12s |
| Mean Time To Detect (MTTD) | 1m 08s |
| Regional failover RTO | 42s |
| Regional failover RPO | 0s |

Targets are defined per service in its SLO document and reviewed quarterly. A service
cannot be onboarded without a signed-off SLO and error budget policy.

## Error Budgets

- Each SLO has an error budget; sustained burn pauses new feature work for the owning team.
- Burn-rate alerts trigger at 14.4x / 6x / 1x windows mapped to SEV-1 / SEV-2 / SEV-3.
- Budget consumption is reviewed weekly and drives reliability investment.

## Incident Response

Incidents follow the documented [runbook](/engineering/runbooks/) and
[incident report](/engineering/incidents/) processes:

1. **Detect** — automated alerting or user reports; MTTD tracked.
2. **Respond** — on-call engages, declares severity, and follows the relevant runbook.
3. **Mitigate** — automation first, manual fallback documented.
4. **Learn** — a post-mortem records timeline, root cause, impact, and action items; systemic
   fixes are tracked to closure.

## Chaos Engineering

- The [Simulation Engine](/aethel/simulation/) runs scheduled chaos experiments (pod
  termination, network faults, region loss) against a copy of the production topology.
- Every experiment has a hypothesis and a validation step; results feed back into
  runbooks and capacity plans.

Related documents: [Observability](/engineering/docs/observability/),
[Incident Reports](/engineering/incidents/), [Platform Status](/engineering/status/).
