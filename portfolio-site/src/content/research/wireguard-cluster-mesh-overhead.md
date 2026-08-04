---
title: "WireGuard Overhead in Cilium Cluster Mesh: A Throughput Study"
description: "Measured CPU and throughput overhead of kernel-level WireGuard encryption for east-west cluster-mesh traffic versus unencrypted traffic in the AETHEL Cloud simulation."
date: 2026-04-03
author: "Korab Cenaj"
tags: ["cilium", "wireguard", "performance", "benchmark", "networking"]
type: benchmark
draft: false
---

## Abstract

Cilium Cluster Mesh encrypts cross-cluster traffic at the kernel level with WireGuard.
This study measures the practical overhead of that encryption for the traffic patterns the
AETHEL Cloud simulation generates: many small requests and streaming events.

## Test Design

- Two clusters connected by Cluster Mesh; traffic generated with a load generator.
- Two modes compared: WireGuard encryption on vs off (same topology, same load).
- Metrics: throughput (requests/s), p99 latency, and node CPU attributable to encryption.

## Results

| Mode | Throughput (req/s) | p99 Latency | Encryption CPU (per node) |
|:---|:---|:---|:---|
| Unencrypted | 48,200 | 41ms | 0% |
| WireGuard | 46,900 | 44ms | ~4% |

## Analysis

- **Throughput impact ≈ 2.7%** for request-dominated traffic; negligible for the platform's
  traffic profile.
- **Latency impact ≈ 3ms p99**, dominated by the crypto handshake on new flows; long-lived
  connections amortise it away.
- **CPU cost ≈ 4%** per node at peak — acceptable given that encryption is required by the
  security model.

## Conclusion

WireGuard's kernel-level implementation makes always-on cross-cluster encryption affordable
at the platform's scale. The measured overhead is far below the cost of retrofitting
encryption later, and the security benefit (zero-trust east-west traffic) outweighs the
~3% throughput trade-off.

## Limitations

The benchmark runs in the simulation environment on shared nodes; absolute numbers are
indicative, not a production guarantee. Relative overhead (WireGuard vs baseline) is the
useful signal.
