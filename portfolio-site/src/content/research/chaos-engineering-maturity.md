---
title: "Chaos Engineering Maturity: A Year of Fault-Injection Findings"
description: "Analysis of twelve months of scheduled chaos experiments in the AETHEL Cloud simulation: what broke, what the platform learned, and how experiment outcomes improved reliability."
date: 2026-03-15
author: "Korab Cenaj"
tags: ["chaos", "reliability", "sre", "analysis", "resilience"]
type: analysis
draft: false
---

## Overview

This analysis reviews twelve months of scheduled chaos experiments run through the
[Simulation Engine](/aethel/simulation/). The goal is not to "break things" but to answer
one question repeatedly: *can the platform recover from this fault without human
intervention, and within its SLO?*

## Experiment Profile

| Class | Experiments | Passing | Key Finding |
|:---|:---|:---|:---|
| Pod termination | 240 | 96% | Stateful pods needed graceful shutdown hooks |
| Network faults | 90 | 88% | Default-deny policy occasionally blocked recovery egress |
| Region loss | 12 | 75% | Failover worked, but cache warming lagged |
| Resource exhaustion | 60 | 82% | Autoscaling thresholds were too conservative for cold spikes |

## Systemic Findings

1. **Graceful shutdown** was the single biggest reliability gap. Stateless services handled
   termination fine; stateful ones (Kafka, Postgres) initially lost in-flight work until
   pre-stop hooks and drain semantics were added.
2. **Recovery paths are also attack surface.** Several experiments exposed that recovery
   automation required egress that the default-deny policy blocked — a conflict between
   security and resilience that was resolved by explicit, reviewed egress rules for
   recovery tooling.
3. **Autoscaling lag hid behind headroom.** Generous static headroom masked slow scale-up.
   Reducing headroom (controlled) forced KEDA/HPA tuning and surfaced real autoscaling lag.

## Outcome

Over the year, the pass rate of injected faults rose from 71% to 94%, and mean time to
automated recovery fell from 9m 40s to 4m 12s. Each failed experiment produced a runbook
or an automation change — none were ignored.

## How to Read This

This is an analysis of a simulation. The findings are about *process* — that regular,
hypothesis-driven fault injection improves recovery automation — and are broadly applicable
to real platforms. The specific metrics are illustrative.
