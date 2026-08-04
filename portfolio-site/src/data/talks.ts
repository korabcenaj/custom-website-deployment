/**
 * talks.ts — Single source of truth for talk/presentation records.
 *
 * Extracted from the talks index page so the content graph can link
 * talks ↔ projects, articles, research and architecture from anywhere.
 */
export interface Talk {
  title: string;
  event: string;
  abstract: string;
  date: string;
  slides: string;
  tags: string[];
}

export const talks: Talk[] = [
  {
    title: 'Building a Multi-Cloud Platform with Cilium',
    event: 'Illustrative demo talk',
    abstract:
      'How a multi-cloud Kubernetes platform spanning GCP, AWS, and OCI could use Cilium service mesh for cross-cluster connectivity, transparent encryption, and observability.',
    date: '2026-04-02',
    slides: '/talks/kubecon-2026-slides.pdf',
    tags: ['Cilium', 'Multi-Cloud', 'Kubernetes', 'Networking', 'Service Mesh'],
  },
  {
    title: 'GitOps at Scale: ArgoCD App-of-Apps',
    event: 'Illustrative demo talk',
    abstract:
      'Managing a large microservice estate across cloud providers with the ArgoCD App-of-Apps pattern: secrets management, environment promotion, and rollback strategies.',
    date: '2026-02-18',
    slides: '/talks/gitopscon-2026-slides.pdf',
    tags: ['GitOps', 'ArgoCD', 'Kubernetes', 'CI/CD', 'Secrets'],
  },
  {
    title: 'Zero-Trust Networking with WireGuard Mesh',
    event: 'Illustrative demo talk',
    abstract:
      'Implementing zero-trust network policies across multi-cloud Kubernetes clusters using WireGuard mesh networking, Cilium network policies, and mTLS service identity.',
    date: '2025-10-15',
    slides: '/talks/cloudnativecon-2025-slides.pdf',
    tags: ['WireGuard', 'Zero Trust', 'Networking', 'Cilium', 'Security'],
  },
  {
    title: 'Platform Engineering: From 0 to 50 Services',
    event: 'Illustrative demo talk',
    abstract:
      'The journey of building an internal developer platform from scratch: service templates, golden paths, self-service infrastructure, and the organisational changes that make it stick.',
    date: '2025-06-20',
    slides: '/talks/platformeng-2025-slides.pdf',
    tags: ['Platform Engineering', 'Kubernetes', 'Developer Platform', 'Self-Service'],
  },
  {
    title: 'Observability Beyond Metrics',
    event: 'Illustrative demo talk',
    abstract:
      'Moving beyond traditional metrics to a three-pillar observability model with OpenTelemetry, distributed tracing with Tempo, structured logging with Loki, and alerting that actually reduces noise.',
    date: '2025-03-12',
    slides: '/talks/srecon-2025-slides.pdf',
    tags: ['Observability', 'OpenTelemetry', 'Prometheus', 'Grafana', 'SRE'],
  },
  {
    title: 'Terraform at Enterprise Scale',
    event: 'Illustrative demo talk',
    abstract:
      'Managing Terraform across multiple cloud providers and teams: module registries, state management strategies, policy-as-code with Sentinel, and CI/CD integration for infrastructure changes.',
    date: '2024-11-08',
    slides: '/talks/hashiconf-2024-slides.pdf',
    tags: ['Terraform', 'IaC', 'Multi-Cloud', 'Automation', 'Policy-as-Code'],
  },
];
