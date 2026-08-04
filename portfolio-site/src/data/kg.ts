/**
 * kg.ts — typed reader for the Knowledge Graph portal export.
 *
 * The portfolio is a READ-ONLY consumer of the AETHEL Knowledge Graph (the
 * single source of truth). Every engineering explorer reads from
 * `data/kg/knowledge-graph.json`, which is regenerated from the cloud repo by
 * `npm run kg:sync` — never hand-edited here.
 *
 * No engineering content lives in the portfolio; this module only reshapes the
 * graph data for presentation.
 */
import kgJson from './kg/knowledge-graph.json';

/* ---- Local presentation types (mirror of the KG PortalExport) ---- */
export interface KgRef { id: string; kind: string; name: string }
export interface KgEdge { source: string; target: string; type: string; label?: string }
export interface KgEntity {
  id: string;
  kind: string;
  name: string;
  description?: string;
  metadata?: Record<string, unknown>;
  links?: Array<{ type: string; target: string; label?: string }>;
  [k: string]: unknown;
}
export interface KgService {
  id: string; name: string; domain: string; tier?: number; sla: string; stack: string;
  middleware: string[]; owner: string; description?: string;
  dependsOn: string[]; produces: string[]; consumes: string[]; runbooks: string[];
}
export interface KgIncident {
  id: string; name: string; category: string; severity: string; mttd: string; mttr: string;
  owner: string; affected: string[]; runbook?: string; adrs: string[];
}
export interface KgRunbook {
  id: string; name: string; alert: string; severity: string; owner: string;
  alertsOn: string[]; related: string[];
}
export interface KgAdr {
  id: string; name: string; technology: string; status: string; owner: string;
  motivatedBy: string[]; relatedDocs: KgRef[];
}
export interface KgRfc {
  id: string; name: string; domain: string; status: string; author: string; owner: string;
  implementedBy: string[]; motivatedBy: string[];
}
export interface KgTechGroup { name: string; count: number; entities: KgRef[] }
export interface KgOwnershipGroup { owner: string; count: number; kinds: Record<string, number>; entities: KgRef[] }

export interface PortalExport {
  schemaVersion: string;
  generatedAt: string;
  source: { catalogDir?: string; revision?: string };
  stats: { nodes: number; edges: number; byKind: Record<string, number>; byEdgeType: Record<string, number> };
  nodes: KgEntity[];
  edges: KgEdge[];
  teams: Array<{ id: string; name: string; entityCount: number }>;
  services: KgService[];
  platformServices: KgEntity[];
  workloads: KgEntity[];
  incidents: KgIncident[];
  runbooks: KgRunbook[];
  adrs: KgAdr[];
  rfcs: KgRfc[];
  dependencies: { serviceGraph: { nodes: KgRef[]; edges: KgEdge[] }; cycles: string[][]; criticalPath: string[] };
  technology: { stacks: KgTechGroup[]; middleware: KgTechGroup[]; technologies: KgTechGroup[] };
  ownership: { byOwner: KgOwnershipGroup[]; gaps: KgRef[] };
  roadmap: { rfcs: KgRfc[]; techDebt: KgEntity[]; capabilities: KgEntity[]; releases: KgEntity[] };
  architecture: {
    topology: { nodes: KgRef[]; edges: KgEdge[] };
    domains: Array<{ name: string; services: KgRef[] }>;
    environments: KgEntity[]; clusters: KgEntity[]; namespaces: KgEntity[]; clouds: KgEntity[];
  };
}

export const kg = kgJson as unknown as PortalExport;

/** Look up any entity by id (nodes include every catalog entity). */
export function entity(id: string) {
  return kg.nodes.find((n) => n.id === id);
}

/** Display name for an entity id (falls back to the id itself). */
export function entityName(id: string): string {
  return entity(id)?.name ?? id;
}

/** Outgoing link targets of an entity for a link type. */
export function out(id: string, type: string): string[] {
  return kg.edges
    .filter((e) => e.source === id && e.type === type)
    .map((e) => e.target)
    .filter((t) => entity(t) !== undefined); // skip dangling references
}

/** Incoming link sources of an entity for a link type. */
export function inc(id: string, type: string): string[] {
  return kg.edges
    .filter((e) => e.target === id && e.type === type)
    .map((e) => e.source)
    .filter((s) => entity(s) !== undefined); // skip dangling references
}

/** Owner id → human label (team.* → name). */
export function ownerLabel(owner: string): string {
  return entity(owner)?.name ?? owner.split('.').pop() ?? owner;
}

export const SEVERITY_RANK: Record<string, number> = { 'SEV-1': 1, 'SEV-2': 2, 'SEV-3': 3 };
export const sevRank = (s: string): number => SEVERITY_RANK[s] ?? 9;

export const STATUS_ORDER: Record<string, number> = {
  accepted: 0, approved: 0, proposed: 1, draft: 2, deprecated: 3, rejected: 3, superseded: 4,
};

export function byStatus<T extends { status: string }>(items: T[]): Map<string, T[]> {
  const map = new Map<string, T[]>();
  for (const i of items) {
    const s = i.status || 'unknown';
    map.set(s, [...(map.get(s) ?? []), i]);
  }
  return map;
}

/** Collapse a team id into a friendly slug for URLs. */
export function ownerSlug(owner: string): string {
  return owner.replace(/^team\./, '');
}

/** Render a tier (0-3) as a readable label. */
export function tierLabel(tier?: number): string {
  if (tier === 0) return 'Tier 0 (critical)';
  if (tier === 1) return 'Tier 1 (high)';
  if (tier === 2) return 'Tier 2 (standard)';
  if (tier === 3) return 'Tier 3 (best effort)';
  return '—';
}
