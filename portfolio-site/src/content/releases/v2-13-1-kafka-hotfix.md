---
title: "Kafka Hotfix: Rebalance Quiescence"
description: "Hotfix addressing excessive partition rebalances during broker restarts by adding quiescence to the Strimzi rebalance controller."
version: "2.13.1"
date: 2026-07-18
author: "AETHEL Cloud"
tags: ["kafka", "strimzi", "hotfix", "reliability"]
type: hotfix
draft: false
---

## Summary

A hotfix to the Kafka platform layer following [inc.0001 — Strimzi Kafka Zookeeper partition & lag surge](/engineering/incidents/inc.0001/),
where a broker restart triggered repeated partition rebalances and replication lag.

## Fix

- Added a quiescence period to the Strimzi Cruise Control rebalance configuration so
  rebalancing waits for in-flight replica movements to settle.
- Pinned the Kafka image to a validated digest; removed the rolling tag from the GitOps
  manifests.

## Impact

- Broker restarts no longer cascade into rebalance loops.
- Under-replicated partitions recovered in under 3 minutes (previously > 15).
- No API or data changes; safe to roll out to all clusters via ArgoCD.

## Verification

- Validated against the [Kafka Consumer Group Lag runbook](/engineering/runbooks/rb.0103/).
- Chaos experiment (broker termination) now passes with zero consumer-group lag growth.
