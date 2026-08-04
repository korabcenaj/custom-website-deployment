/**
 * AETHEL Cloud — Architecture data model.
 *
 * Typed, structured service catalog used by the interactive Architecture
 * Explorer and shared by future visualisations (cloud topology, Kubernetes
 * topology, event flows, timelines).
 *
 * This is the "single source of truth" for service-level architecture data:
 * adding a service here (or a new domain) automatically updates the explorer.
 * Dependencies are typed (`sync` API call vs `async` Kafka event) so the graph
 * can render event-flow semantics.
 */

export const SERVICE_DOMAINS = ['Billing', 'Orders', 'Analytics', 'AI/ML', 'Storage'] as const;
export type ServiceDomain = (typeof SERVICE_DOMAINS)[number];

export type Communication = 'sync' | 'async';

export interface ServiceDependency {
  /** Id of the service this service depends on. */
  target: string;
  /**
   * 'sync'  — synchronous API call (gRPC/REST).
   * 'async' — asynchronous event published to Kafka (event flow).
   */
  type: Communication;
  /** For async edges, the Kafka topic the event is published to. */
  topic?: string;
}

export interface ArchitectureService {
  /** Stable identifier, also used as a URL fragment. */
  id: string;
  /** Display name (the Kubernetes service name). */
  name: string;
  domain: ServiceDomain;
  description: string;
  /** Typed dependency edges. */
  dependencies: ServiceDependency[];
  /** Optional link to related documentation. */
  docs?: string;
}

/** Helper for concise, readable dependency declarations. */
const sync = (target: string): ServiceDependency => ({ target, type: 'sync' });
const event = (target: string, topic: string): ServiceDependency => ({ target, type: 'async', topic });

/**
 * Representative catalog of 15 of the platform's 50 microservices, grouped by
 * domain, with typed dependency edges for the interactive explorer.
 */
export const services: ArchitectureService[] = [
  // -- Billing ------------------------------------------------------------
  {
    id: 'billing-api',
    name: 'billing-api',
    domain: 'Billing',
    description: 'REST API for billing operations: invoices, subscriptions, payment methods, and account balances.',
    dependencies: [sync('cache-manager'), sync('object-store-api'), event('analytics-ingest', 'analytics.events')],
  },
  {
    id: 'billing-worker',
    name: 'billing-worker',
    domain: 'Billing',
    description: 'Async worker that processes billing events, generates invoices, and reconciles payment records.',
    dependencies: [sync('invoice-generator'), sync('object-store-api')],
  },
  {
    id: 'invoice-generator',
    name: 'invoice-generator',
    domain: 'Billing',
    description: 'Generates PDF invoices on schedule, handles tax calculations, and delivers via email and portal.',
    dependencies: [sync('object-store-api')],
  },
  // -- Orders -------------------------------------------------------------
  {
    id: 'order-api',
    name: 'order-api',
    domain: 'Orders',
    description: 'REST API for order management: create, update, cancel, and query orders with real-time status.',
    dependencies: [event('order-processor', 'orders.created'), sync('cache-manager')],
  },
  {
    id: 'order-processor',
    name: 'order-processor',
    domain: 'Orders',
    description: 'Event-driven order processing pipeline: validation, inventory reservation, payment capture, and fulfilment.',
    dependencies: [sync('billing-api'), sync('object-store-api'), event('analytics-ingest', 'analytics.events')],
  },
  {
    id: 'order-history',
    name: 'order-history',
    domain: 'Orders',
    description: 'Read-optimised order history service with CQRS pattern, full-text search, and pagination.',
    dependencies: [event('search-indexer', 'orders.indexed'), sync('cache-manager')],
  },
  // -- Analytics ----------------------------------------------------------
  {
    id: 'analytics-ingest',
    name: 'analytics-ingest',
    domain: 'Analytics',
    description: 'High-throughput telemetry ingestion service. Receives events from all services and writes to Kafka.',
    dependencies: [event('analytics-aggregator', 'analytics.raw')],
  },
  {
    id: 'analytics-aggregator',
    name: 'analytics-aggregator',
    domain: 'Analytics',
    description: 'Rolls up raw telemetry into time-bucketed aggregates: minute, hourly, daily, and weekly rollups.',
    dependencies: [event('feature-store', 'features.batch'), sync('dashboard-api')],
  },
  {
    id: 'dashboard-api',
    name: 'dashboard-api',
    domain: 'Analytics',
    description: 'Serves analytics dashboard queries with pre-computed aggregations and real-time data blending.',
    dependencies: [sync('cache-manager')],
  },
  // -- AI/ML --------------------------------------------------------------
  {
    id: 'ml-inference',
    name: 'ml-inference',
    domain: 'AI/ML',
    description: 'GPU-accelerated model serving endpoint. Handles fraud detection, recommendations, and forecasting.',
    dependencies: [sync('feature-store'), sync('model-registry')],
  },
  {
    id: 'feature-store',
    name: 'feature-store',
    domain: 'AI/ML',
    description: 'Centralised feature store for ML models. Serves real-time and batch features with sub-10ms latency.',
    dependencies: [sync('cache-manager')],
  },
  {
    id: 'model-registry',
    name: 'model-registry',
    domain: 'AI/ML',
    description: 'ML model lifecycle management: versioning, A/B testing, promotion, and rollback capabilities.',
    dependencies: [sync('object-store-api')],
  },
  // -- Storage ------------------------------------------------------------
  {
    id: 'object-store-api',
    name: 'object-store-api',
    domain: 'Storage',
    description: 'S3-compatible object storage API for document management, media assets, and backup archives.',
    dependencies: [],
  },
  {
    id: 'cache-manager',
    name: 'cache-manager',
    domain: 'Storage',
    description: 'Redis cluster management service: cache invalidation, warm-up strategies, and eviction policies.',
    dependencies: [],
  },
  {
    id: 'search-indexer',
    name: 'search-indexer',
    domain: 'Storage',
    description: 'Elasticsearch indexing service. Maintains search indices for products, orders, and user content.',
    dependencies: [],
  },
];

/** Convenience index for edge resolution. */
export const serviceIndex: Record<string, ArchitectureService> = Object.fromEntries(
  services.map((s) => [s.id, s]),
);

/** Count edges by communication type. */
export const edgeStats = services.reduce(
  (acc, s) => {
    for (const d of s.dependencies) acc[d.type] += 1;
    return acc;
  },
  { sync: 0, async: 0 } as Record<Communication, number>,
);
