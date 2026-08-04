---
title: "Observability"
description: "The AETHEL Cloud observability stack: OpenTelemetry pipeline, metrics, logs, traces, dashboards, and alerting."
slug: "observability"
category: "Observability"
tags: ["observability", "opentelemetry", "prometheus", "grafana", "slo"]
order: 1
draft: false
updated: 2026-06-19
---

## Principles

- **Three pillars, one pipeline**: metrics, logs, and traces are collected through
  OpenTelemetry and correlated with a common set of labels (`service`, `namespace`,
  `cluster`, `env`).
- **SLO-driven alerting**: alerts fire on burn rate, not raw thresholds, so on-call
  attention tracks user impact.
- **Everything is a golden signal**: latency, traffic, errors, and saturation are exposed
  by every service.

## Pipeline

```mermaid
flowchart LR
    subgraph Apps["Workloads"]
        SVC["Services (OTel SDK)"]
        K8S["Cluster telemetry"]
    end
    subgraph Collect["Collectors"]
        AGENT["OTel Collector (daemonset)"]
        GW["OTel Collector (gateway)"]
    end
    subgraph Backends["Backends"]
        PROM[("Prometheus")]
        LOKI[("Loki")]
        TEMPO[("Tempo")]
    end
    SVC --> AGENT
    K8S --> AGENT
    AGENT --> GW
    GW --> PROM
    GW --> LOKI
    GW --> TEMPO
```

## Dashboards and Alerting

- Grafana hosts a [dashboard](/engineering/dashboard/) with DORA metrics, service health,
  and SLO burn-rate views, exported from the platform's dashboard definition.
- Alertmanager routes to the on-call rotation with severity mapping; every alert has a
  linked runbook.
- The [Status page](/engineering/status/) reflects component health derived from the same
  telemetry.

## Instrumentation Requirements

- Every service must expose a `/metrics` endpoint and export OTel traces.
- Service onboarding includes a mandatory SLO, dashboard, and alert review before
  acceptance into the platform.

Related documents: [Reliability & SLOs](/engineering/docs/reliability-slos/),
[System Architecture](/engineering/docs/system-architecture/).
